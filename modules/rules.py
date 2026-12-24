import re


def apply_rules(text, tone):
    text = text.strip()
    if tone == "Professional":
        return re.sub(r"!+", ".", text)
    return text
