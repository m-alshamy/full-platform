#!/usr/bin/env python3
import argparse
import re
import shutil
import subprocess
import sys
import threading
import time
from pathlib import Path

SCRIPT_DIR = Path(__file__).resolve().parent

# ======================================================================
#  الإعدادات (عدّل هنا فقط)
# ======================================================================
CONFIG = {
    # المسارات الافتراضية (نسبةً لمكان السكربت)
    "defaultSourceDir": "src",
    "defaultOutputDir": "public",

    # ملف المكونات (نسبةً لمجلد المصدر)
    "componentsFile": "components.html",

    # امتداد الملفات التي يُبحث فيها عن وسوم include (خارج قائمة التجاهل)
    "htmlExtensions": [".html"],

    # ما يُتجاهل عند النسخ للإنتاج: اسم مجرد (في أي مستوى) أو مسار نسبي من المصدر
    "ignoreList": [
        "components.html",
        "src/input.css",       # مدخل tailwind
        "dist/output.css",     # يُنتَج في الإنتاج من tailwind --minify فقط
        "node_modules",
        ".git",
        ".DS_Store",
        "drafts",
    ],

    # هيكل العلامات في صفحات html ({name} مكان اسم المكون)
    "pageStartTag": "<!-- start:{name} -->",
    "pageEndTag": "<!-- end:{name} -->",

    # هيكل العلامات في ملف المكونات
    "componentStartTag": "<!-- component:{name} -->",
    "componentEndTag": "<!-- /component:{name} -->",

    "nameChars": r"[a-zA-Z0-9_.-]+",

    # هل تبقى العلامات في html الإنتاج؟ (ملفات المصدر تحتفظ بها دائمًا)
    "keepTagsInOutput": True,

    "encoding": "utf-8",

    # --- tailwind (للبناء النهائي فقط؛ المراقبة تشغَّل منفصلة) ---
    "tailwindEnabled": True,
    "tailwindBinary": "./tailwindcss-linux-x64",   # نسبةً لمكان السكربت
    "tailwindInput": "src/input.css",              # نسبةً لمجلد المصدر
    "tailwindOutput": "dist/output.css",           # نسبةً لمجلد المصدر (ولمجلد الإنتاج)
    "tailwindMinifyArgs": ["--minify"],

    # --- تنظيف التعليقات في الإنتاج ---
    "cleanCommentsEnabled": True,
    "cleanScript": "clean.py",                     # نسبةً لمكان السكربت

    # --- سطر الأوامر ---
    "watchFlag": "--watch",
    "buildFlag": "--build",
    "pollIntervalSec": 0.5,

    # --- سؤال التأكيد عند إيقاف المراقبة ---
    "askBuildOnExit": True,
    "confirmPrompt": "\nRun the final build now? This will EMPTY the output folder. [y/N]: ",
    "confirmYes": ["y", "yes"],

    # بادئات الطباعة
    "logPrefix": "[build]   ",
    "tailwindLogPrefix": "[tailwind]",
}


# ======================================================================
#  أدوات مساعدة
# ======================================================================
def log(prefix, msg):
    print(f"{prefix} {msg}", flush=True)


def info(msg):
    log(CONFIG["logPrefix"], msg)


def warn(msg):
    log(CONFIG["logPrefix"], f"Warning: {msg}")


def is_inside(parent: Path, child: Path) -> bool:
    try:
        child.resolve().relative_to(parent.resolve())
        return True
    except ValueError:
        return False


def template_to_pattern(template: str, replacement: str) -> str:
    def part_to_regex(part):
        return "".join(
            r"\s*" if s.isspace() else re.escape(s)
            for s in re.split(r"(\s+)", part) if s
        )
    return replacement.join(part_to_regex(p) for p in template.split("{name}"))


def build_pair_regex(start_tpl: str, end_tpl: str):
    start = template_to_pattern(start_tpl, f"(?P<name>{CONFIG['nameChars']})")
    end = template_to_pattern(end_tpl, "(?P=name)")
    return re.compile(
        f"(?P<start>{start})(?P<body>.*?)(?P<end>{end})", re.DOTALL
    )


def is_ignored(rel: str) -> bool:
    parts = rel.replace("\\", "/").split("/")
    ignore = CONFIG["ignoreList"]
    return any(
        p in ignore or "/".join(parts[: i + 1]) in ignore
        for i, p in enumerate(parts)
    )


def unsafe_output(source_dir: Path, output_dir: Path) -> bool:
    return is_inside(output_dir, source_dir) or is_inside(output_dir, SCRIPT_DIR)


# ======================================================================
#  المكونات و html
# ======================================================================
def load_components(source_dir: Path) -> dict:
    file = source_dir / CONFIG["componentsFile"]
    if not file.exists():
        warn(f"components file not found: {file}")
        return {}
    content = file.read_text(encoding=CONFIG["encoding"])
    regex = build_pair_regex(CONFIG["componentStartTag"], CONFIG["componentEndTag"])
    return {m["name"]: m["body"].strip() for m in regex.finditer(content)}


def inject_components(html: str, components: dict, label: str) -> str:
    regex = build_pair_regex(CONFIG["pageStartTag"], CONFIG["pageEndTag"])

    def repl(m):
        name = m["name"]
        if name not in components:
            warn(f'component "{name}" not found (used in {label})')
            return m.group(0)
        return f"{m['start']}\n{components[name]}\n{m['end']}"

    return regex.sub(repl, html)


def strip_tags(html: str) -> str:
    """يزيل علامات البداية والنهاية ويُبقي المحتوى (للإنتاج فقط)."""
    regex = build_pair_regex(CONFIG["pageStartTag"], CONFIG["pageEndTag"])
    return regex.sub(lambda m: m["body"].strip("\n"), html)


def update_source_html(path: Path, components: dict, label: str) -> bool:
    """يعدّل ملف html الأصلي في مكانه، ويكتب فقط إن تغيّر المحتوى."""
    if not path.exists():
        return False
    old = path.read_text(encoding=CONFIG["encoding"])
    new = inject_components(old, components, label)
    if new == old:
        return False
    path.write_text(new, encoding=CONFIG["encoding"])
    info(f"Updated: {label}")
    return True


def find_html_files(source_dir: Path, output_dir: Path = None):
    """يعيد المسارات النسبية (posix) لكل ملفات html غير المتجاهلة في المصدر."""
    found = []
    out = output_dir.resolve() if output_dir else None

    def walk(current: Path):
        for item in sorted(current.iterdir()):
            rel = item.relative_to(source_dir).as_posix()
            if is_ignored(rel):
                continue
            if out and item.resolve() == out:      # الإنتاج داخل المصدر
                continue
            if item.is_dir():
                walk(item)
            elif item.suffix.lower() in CONFIG["htmlExtensions"]:
                found.append(rel)

    walk(source_dir)
    return found


# ======================================================================
#  tailwind (التصغير في البناء النهائي)
# ======================================================================
def tailwind_available() -> bool:
    if not CONFIG["tailwindEnabled"]:
        return False
    binary = SCRIPT_DIR / CONFIG["tailwindBinary"]
    if not binary.exists():
        warn(f"tailwind binary not found: {binary}")
        return False
    return True


def run_tailwind(input_path: Path, output_path: Path, extra_args) -> int:
    binary = str(SCRIPT_DIR / CONFIG["tailwindBinary"])
    cmd = [binary, "-i", str(input_path), "-o", str(output_path), *extra_args]
    info("Running: " + " ".join(cmd))
    proc = subprocess.Popen(
        cmd,
        cwd=SCRIPT_DIR,
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        text=True,
        encoding="utf-8",
        errors="replace",
        bufsize=1,
    )

    def pump():
        for line in proc.stdout:
            line = line.rstrip()
            if line:
                log(CONFIG["tailwindLogPrefix"], line)

    t = threading.Thread(target=pump, daemon=True)
    t.start()
    code = proc.wait()
    t.join()
    return code


# ======================================================================
#  تنظيف التعليقات في الإنتاج
# ======================================================================
def run_clean_script(output_dir: Path) -> int:
    clean_path = SCRIPT_DIR / CONFIG["cleanScript"]
    if not clean_path.exists():
        warn(f"clean script not found: {clean_path}")
        return 1
    cmd = [sys.executable, str(clean_path), str(output_dir)]
    info("Running comment cleaner...")
    res = subprocess.run(cmd, cwd=SCRIPT_DIR)
    return res.returncode


# ======================================================================
#  البناء النهائي (--build)
# ======================================================================
def clean_dir(directory: Path):
    if not directory.exists():
        directory.mkdir(parents=True, exist_ok=True)
        return
    for child in directory.iterdir():
        if child.is_dir() and not child.is_symlink():
            shutil.rmtree(child)
        else:
            child.unlink()


def copy_tree(source_dir: Path, output_dir: Path, current: Path = None):
    current = current or source_dir
    (output_dir / current.relative_to(source_dir)).mkdir(parents=True, exist_ok=True)
    for item in current.iterdir():
        rel = item.relative_to(source_dir).as_posix()
        if is_ignored(rel):
            continue
        if item.resolve() == output_dir.resolve():
            continue
        if item.is_dir():
            copy_tree(source_dir, output_dir, item)
        else:
            shutil.copy2(item, output_dir / rel)


def final_build(source_dir: Path, output_dir: Path) -> int:
    info(f"Source: {source_dir}")
    info(f"Output: {output_dir}")

    if unsafe_output(source_dir, output_dir):
        print("Unsafe output folder: it equals or contains the source/script "
              "folder. Aborting to avoid data loss.", file=sys.stderr)
        return 1

    # فحص مسبق: لا نفرغ الإنتاج قبل التأكد من وجود tailwind
    if CONFIG["tailwindEnabled"] and not tailwind_available():
        print("Aborting: tailwind is required for the final build "
              "(output folder was not touched).", file=sys.stderr)
        return 1

    # 1) تعديل html الأصلي في المصدر من ملف المكونات
    components = load_components(source_dir)
    html_files = find_html_files(source_dir, output_dir)
    for rel in html_files:
        update_source_html(source_dir / rel, components, rel)

    # 2) تفريغ الإنتاج ونسخ كل شيء (مع التجاهل)
    clean_dir(output_dir)
    copy_tree(source_dir, output_dir)

    # 3) إزالة العلامات من html الإنتاج إن طُلب ذلك
    if not CONFIG["keepTagsInOutput"]:
        for rel in html_files:
            p = output_dir / rel
            if p.exists():
                text = p.read_text(encoding=CONFIG["encoding"])
                p.write_text(strip_tags(text), encoding=CONFIG["encoding"])

    # 4) tailwind minify في الإنتاج فقط
    if CONFIG["tailwindEnabled"]:
        code = run_tailwind(
            source_dir / CONFIG["tailwindInput"],
            output_dir / CONFIG["tailwindOutput"],
            CONFIG["tailwindMinifyArgs"],
        )
        if code != 0:
            warn(f"tailwind exited with code {code}")
            return code

    # 5) تشغيل سكربت تنظيف التعليقات في مجلد الإنتاج فقط (آخر خطوة)
    if CONFIG["cleanCommentsEnabled"]:
        code = run_clean_script(output_dir)
        if code != 0:
            warn(f"clean script exited with code {code}")
            return code

    info("Build completed successfully.")
    return 0


# ======================================================================
#  وضع المراقبة (--watch): يعدّل html المصدر فقط والإنتاج لا يُمس
# ======================================================================
def mtime(path: Path):
    try:
        return path.stat().st_mtime_ns
    except FileNotFoundError:
        return None


def ask_yes_no() -> bool:
    try:
        answer = input(CONFIG["confirmPrompt"]).strip().lower()
    except (EOFError, KeyboardInterrupt):
        print()
        return False
    return answer in CONFIG["confirmYes"]


def watch(source_dir: Path, output_dir: Path) -> int:
    comp_path = source_dir / CONFIG["componentsFile"]
    components = load_components(source_dir)
    comp_state = mtime(comp_path)
    state = {}   # rel -> mtime

    def process(rel):
        p = source_dir / rel
        update_source_html(p, components, rel)
        state[rel] = mtime(p)   # لتجاهل كتابتنا نحن

    for rel in find_html_files(source_dir, output_dir):
        process(rel)

    info("Watching for changes... (Ctrl+C to stop)")
    try:
        while True:
            time.sleep(CONFIG["pollIntervalSec"])

            current = find_html_files(source_dir, output_dir)

            # ملفات حُذفت
            for rel in list(state):
                if rel not in current:
                    del state[rel]

            # المكونات تغيّرت: أعد معالجة الكل
            if mtime(comp_path) != comp_state:
                time.sleep(0.05)
                comp_state = mtime(comp_path)
                info(f"Components changed: {CONFIG['componentsFile']}")
                components = load_components(source_dir)
                for rel in current:
                    process(rel)
                continue

            # ملفات جديدة أو معدّلة
            for rel in current:
                if rel not in state or mtime(source_dir / rel) != state[rel]:
                    time.sleep(0.05)
                    process(rel)
    except KeyboardInterrupt:
        print()
        info("Stopping watch...")

    if CONFIG["askBuildOnExit"] and ask_yes_no():
        return final_build(source_dir, output_dir)

    info("Final build skipped. Output folder untouched.")
    return 0


# ======================================================================
#  التشغيل
# ======================================================================
def main() -> int:
    parser = argparse.ArgumentParser(description="Static site builder")
    parser.add_argument("source", nargs="?", help="source folder")
    parser.add_argument("output", nargs="?", help="output folder")
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument(CONFIG["watchFlag"], dest="watch", action="store_true",
                      help="dev mode: keep html components up to date in source")
    mode.add_argument(CONFIG["buildFlag"], dest="build", action="store_true",
                      help="final build into the output folder")
    args = parser.parse_args()

    if not (args.watch or args.build):
        parser.print_help()
        return 0

    source_dir = (Path.cwd() / args.source).resolve() if args.source \
        else SCRIPT_DIR / CONFIG["defaultSourceDir"]
    output_dir = (Path.cwd() / args.output).resolve() if args.output \
        else SCRIPT_DIR / CONFIG["defaultOutputDir"]

    if not source_dir.is_dir():
        print(f"Source folder not found: {source_dir}", file=sys.stderr)
        return 1

    if args.watch:
        return watch(source_dir, output_dir)
    return final_build(source_dir, output_dir)


if __name__ == "__main__":
    sys.exit(main())
