#!/usr/bin/env python3
import re
import sys
from pathlib import Path

# ======================================================================
#  الإعدادات
# ======================================================================
CONFIG = {
    "encoding": "utf-8",
    "htmlExtensions": [".html"],
    "cssExtensions": [".css"],
    "jsExtensions": [".js", ".mjs"],
    # الحفاظ على التعليقات الشرطية أو تعليقات التراخيص (تبدأ بـ /*! أو //!)
    "preserveLicenseComments": True,
    "logPrefix": "[clean]   ",
}


def log(msg: str):
    print(f"{CONFIG['logPrefix']} {msg}", flush=True)


def strip_html_comments(code: str) -> str:
    """يزيل تعليقات HTML مع الحفاظ على تعليقات IE الشرطية إن وجدت."""
    if CONFIG["preserveLicenseComments"]:
        return re.sub(r"<!--(?!\[if\b|<!\[endif).*?-->", "", code, flags=re.DOTALL)
    return re.sub(r"<!--.*?-->", "", code, flags=re.DOTALL)


def strip_css_comments(code: str) -> str:
    """
    يزيل تعليقات CSS /* ... */ بأمان دون المساس بالنصوص داخل علامات التنصيص
    مثل content: "/* not a comment */" أو روابط url().
    """
    pattern = re.compile(
        r'(?P<string>"(?:\\.|[^"\\])*"|\'(?:\\.|[^\'\\])*\')|(?P<comment>/\*.*?\*/)',
        re.DOTALL,
    )

    def repl(m):
        if m.group("string"):
            return m.group("string")
        comment = m.group("comment")
        if CONFIG["preserveLicenseComments"] and comment.startswith("/*!"):
            return comment
        return ""

    return pattern.sub(repl, code)


def strip_js_comments(code: str) -> str:
    """
    يزيل تعليقات JS (// و /* */) بأمان تام مع تجاهل النصوص ('...' و "..." و `...`)
    والتعبيرات النمطية (Regex literals) حتى لا تتعطل الروابط مثل https://
    """
    out = []
    i = 0
    n = len(code)
    in_single = False
    in_double = False
    in_template = False
    in_line_comment = False
    in_block_comment = False
    preserve_block = False
    prev_sig_char = ""

    while i < n:
        ch = code[i]
        nxt = code[i + 1] if i + 1 < n else ""

        if in_line_comment:
            if ch == "\n":
                in_line_comment = False
                out.append(ch)
            i += 1
            continue

        if in_block_comment:
            if ch == "*" and nxt == "/":
                in_block_comment = False
                if preserve_block:
                    out.append("*/")
                i += 2
            else:
                if preserve_block:
                    out.append(ch)
                i += 1
            continue

        if in_single:
            out.append(ch)
            if ch == "\\" and i + 1 < n:
                out.append(nxt)
                i += 2
                continue
            if ch == "'":
                in_single = False
                prev_sig_char = "'"
            i += 1
            continue

        if in_double:
            out.append(ch)
            if ch == "\\" and i + 1 < n:
                out.append(nxt)
                i += 2
                continue
            if ch == '"':
                in_double = False
                prev_sig_char = '"'
            i += 1
            continue

        if in_template:
            out.append(ch)
            if ch == "\\" and i + 1 < n:
                out.append(nxt)
                i += 2
                continue
            if ch == "`":
                in_template = False
                prev_sig_char = "`"
            i += 1
            continue

        # خارج النصوص والتعليقات
        if ch == "'":
            in_single = True
            out.append(ch)
            i += 1
            continue
        if ch == '"':
            in_double = True
            out.append(ch)
            i += 1
            continue
        if ch == "`":
            in_template = True
            out.append(ch)
            i += 1
            continue

        # بداية تعليق سطري //
        if ch == "/" and nxt == "/":
            if CONFIG["preserveLicenseComments"] and i + 2 < n and code[i + 2] == "!":
                out.append("//!")
                i += 3
                while i < n and code[i] != "\n":
                    out.append(code[i])
                    i += 1
                continue
            in_line_comment = True
            i += 2
            continue

        # بداية تعليق متعدد الأسطر /*
        if ch == "/" and nxt == "*":
            in_block_comment = True
            preserve_block = (
                CONFIG["preserveLicenseComments"] and i + 2 < n and code[i + 2] == "!"
            )
            if preserve_block:
                out.append("/*!")
                i += 3
            else:
                i += 2
            continue

        # التحقق من Regex literal مثل /abc/g حتى لا يُعامل // داخله كتعليق
        if ch == "/" and prev_sig_char in ("", "(", ",", "=", ":", "[", "!", "&", "|", "?", "{", "}", ";", "\n"):
            out.append(ch)
            i += 1
            in_char_class = False
            while i < n:
                rc = code[i]
                out.append(rc)
                if rc == "\\" and i + 1 < n:
                    out.append(code[i + 1])
                    i += 2
                    continue
                if rc == "[":
                    in_char_class = True
                elif rc == "]":
                    in_char_class = False
                elif rc == "/" and not in_char_class:
                    i += 1
                    break
                elif rc == "\n":
                    i += 1
                    break
                i += 1
            prev_sig_char = "/"
            continue

        out.append(ch)
        if not ch.isspace():
            prev_sig_char = ch
        elif ch == "\n" and prev_sig_char not in (")", "]", "}", "'", '"', "`"):
            prev_sig_char = "\n"
        i += 1

    return "".join(out)


def clean_empty_lines(text: str) -> str:
    """تنظيف المسافات الزائدة في نهاية الأسطر وتقليص الأسطر الفارغة المتتالية."""
    lines = [line.rstrip() for line in text.splitlines()]
    cleaned = []
    empty_count = 0
    for line in lines:
        if line == "":
            empty_count += 1
            if empty_count <= 1:
                cleaned.append(line)
        else:
            empty_count = 0
            cleaned.append(line)
    return "\n".join(cleaned).strip() + "\n"


def clean_directory(target_dir: Path) -> int:
    if not target_dir.is_dir():
        print(f"Target folder not found: {target_dir}", file=sys.stderr)
        return 1

    cleaned_count = 0
    for path in sorted(target_dir.rglob("*")):
        if not path.is_file():
            continue

        ext = path.suffix.lower()
        if ext in CONFIG["htmlExtensions"]:
            cleaner = strip_html_comments
        elif ext in CONFIG["cssExtensions"]:
            cleaner = strip_css_comments
        elif ext in CONFIG["jsExtensions"]:
            cleaner = strip_js_comments
        else:
            continue

        original = path.read_text(encoding=CONFIG["encoding"])
        stripped = clean_empty_lines(cleaner(original))

        if stripped != original:
            path.write_text(stripped, encoding=CONFIG["encoding"])
            cleaned_count += 1

    log(f"Cleaned comments from {cleaned_count} file(s) in {target_dir.name}/")
    return 0


def main() -> int:
    target = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else (Path(__file__).resolve().parent / "public")
    return clean_directory(target)


if __name__ == "__main__":
    sys.exit(main())
