"""Generate field tables and matched ablation table from versioned evidence."""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def esc(value):
    return "".join({"\\": r"\textbackslash{}", "_": r"\_", "&": r"\&", "%": r"\%",
                    "#": r"\#", "$": r"\$", "{": r"\{", "}": r"\}",
                    "^": r"\textasciicircum{}", "~": r"\textasciitilde{}"}.get(c, c)
                   for c in str(value))


def breakable(value):
    return "".join(esc(c) + (r"\allowbreak{}" if c in "._/[]" else "") for c in str(value))


def unit(key):
    for suffix, value in (("_mps", "m/s"), ("_wh", "Wh"), ("_per_m", "Wh/m"),
                          ("_s", "s"), ("_m", "m")):
        if key.endswith(suffix):
            return value
    if key in ("hazard_index", "reserve_fraction", "battery_scale"):
        return "dimensionless"
    if key in ("priority", "covered_priority", "uncovered_priority"):
        return "priority units"
    return ""


def external(ref):
    base = ROOT / "docs/contracts"
    path = base / ref
    return json.loads((path if path.exists() else base / "schemas" / ref).read_text(encoding="utf8"))


def fields(node, root, path="", seen=()):
    if "$ref" in node:
        ref = node["$ref"]
        if ref in seen:
            return
        if not ref.startswith("#/"):
            target = external(ref)
            yield from fields(target, target, path, seen + (ref,))
            return
        target = root
        for part in ref[2:].split("/"):
            target = target[part.replace("~1", "/").replace("~0", "~")]
        yield from fields(target, root, path, seen + (ref,))
        return
    for keyword in ("oneOf", "anyOf", "allOf"):
        if keyword in node:
            for i, branch in enumerate(node[keyword], 1):
                yield from fields(branch, root, path + f" [variant {i}]", seen)
            return
    for key, sub in node.get("properties", {}).items():
        resolved = sub
        if "$ref" in sub:
            ref = sub["$ref"]
            if ref.startswith("#/"):
                resolved = root
                for part in ref[2:].split("/"):
                    resolved = resolved[part.replace("~1", "/").replace("~0", "~")]
            else:
                resolved = external(ref)
        constant = resolved.get("const")
        inferred = ("boolean" if isinstance(constant, bool) else
                    "string" if isinstance(constant, str) else
                    "number" if isinstance(constant, (float, int)) else
                    "null" if "const" in resolved else
                    "object" if "properties" in resolved else "variant")
        typ = resolved.get("type", inferred)
        limits = ["required" if key in node.get("required", []) else "optional"]
        for k in ("minimum", "exclusiveMinimum", "maximum", "exclusiveMaximum",
                  "minItems", "maxItems", "minLength", "maxLength", "minProperties",
                  "maxProperties", "pattern", "const", "enum"):
            if k in resolved:
                limits.append(f"{k}={resolved[k]}")
        full = f"{path}.{key}" if path else key
        yield full, str(typ) + (f" ({unit(key)})" if unit(key) else ""), "; ".join(limits)
        yield from fields(sub, root, full, seen)
    if node.get("type") == "array" and isinstance(node.get("items"), dict):
        yield from fields(node["items"], root, path + "[]", seen)
    if isinstance(node.get("additionalProperties"), dict):
        sub = node["additionalProperties"]
        if "type" in sub:
            limits = [f"{k}={sub[k]}" for k in ("pattern", "minimum", "maximum") if k in sub]
            yield path + ".{key}", sub["type"], "; ".join(limits) or "map value"
        yield from fields(sub, root, path + ".{key}", seen)


def main():
    catalog = (ROOT / "docs/contracts/catalog.md").read_text(encoding="utf8")
    records = []
    for line in catalog.splitlines():
        cells = [c.strip() for c in line.strip().strip("|").split("|")]
        if len(cells) == 13 and re.fullmatch(r"\d+\.\d+\.\d+", cells[1]):
            records.append(cells)
    if len(records) != 9:
        raise ValueError(f"expected nine catalog interfaces, got {len(records)}")
    lines = []
    for record in records:
        ident, version, owner, schema, _, _, producer, consumer, missing = record[:9]
        doc = json.loads((ROOT / schema).read_text(encoding="utf8"))
        label = ident.replace("_", "-")
        lines.extend([
            rf"\subsubsection*{{{esc(ident)} version {esc(version)}}}",
            f"Table~\\ref{{tab:fields-{label}}} lists the declared fields and structural constraints for this interface. "
            "Nested paths describe records within the enclosing document. Schema constraints supplement the producer's "
            "semantic checks and do not establish physical validity.",
            f"The producer is \\nolinkurl{{{owner}}}. The producer check is \\nolinkurl{{{producer}}} and the consumer check is "
            f"\\nolinkurl{{{consumer}}}. Missing data behavior is {esc(missing)}.",
            r"\begingroup\setlength{\tabcolsep}{3pt}\begin{longtable}{p{0.39\textwidth}p{0.17\textwidth}p{0.37\textwidth}}",
            rf"\caption{{Field names, types, units and declared constraints for the {esc(ident)} interface in the versioned schema.}}\label{{tab:fields-{label}}}\\",
            r"\toprule Field path & Type and unit & Presence and limits \\ \midrule\endfirsthead",
            r"\toprule Field path & Type and unit & Presence and limits \\ \midrule\endhead",
        ])
        if ident == "api":
            rows = [(method.upper() + " " + route, "operation", "responses " + ", ".join(op["responses"]))
                    for route, methods in doc["paths"].items() for method, op in methods.items()]
            for key, schema_node in doc["components"]["schemas"].items():
                rows.extend(fields(schema_node, doc, key))
        else:
            rows = list(fields(doc, doc))
        for field, typ, limits in rows:
            lines.append(f"{breakable(field)} & {breakable(typ)} & {breakable(limits)} " + r"\\")
        lines.extend([r"\bottomrule\end{longtable}\endgroup", ""])
    (ROOT / "manuscripts/technical-report/contract-tables.tex").write_text("\n".join(lines).rstrip() + "\n", encoding="utf8")
    study = json.loads((ROOT / "docs/evidence/commitment-ablation.json").read_text(encoding="utf8"))
    s = study["summary"]
    rows = [("Eligible missions", s["eligible"]), ("Infeasible missions", s["infeasible"]),
            ("Wins / ties / losses", f"{s['wins']} / {s['ties']} / {s['losses']}"),
            ("Mean difference", f"{s['paired_mean']:.3f}"),
            ("95 percent interval", " to ".join(f"{x:.3f}" for x in s["bootstrap_95_percentile"]))]
    out = [r"\begin{table}[ht]\centering",
           r"\caption{Matched comparison of forced nonempty and empty commitments on prospectively generated synthetic missions under identical scenario information.}\label{tab:commitment-ablation}",
           r"\begin{tabular}{ll}\toprule Quantity & Result \\ \midrule"]
    out.extend(f"{a} & {b} " + r"\\" for a, b in rows)
    out.append(r"\bottomrule\end{tabular}\end{table}")
    (ROOT / "manuscripts/recourse-study/commitment-ablation-table.tex").write_text("\n".join(out) + "\n", encoding="utf8")


if __name__ == "__main__":
    main()
