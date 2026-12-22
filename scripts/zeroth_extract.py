"""Zeroth-Korean（CC BY 4.0，https://www.openslr.org/40）測試集工具。

從 Hugging Face 上的 Zeroth 測試集 parquet 讀出逐字稿，寫成文字檔；
若 scripts/zeroth-clips.txt 有列出「題號 utterance_id」，也把那些音檔存到
public/audio/listening/。
"""
import io, json, os, sys
from huggingface_hub import HfApi, hf_hub_download
import pyarrow.parquet as pq

REPOS = ["kresnik/zeroth_korean", "Bingsu/zeroth-korean"]
out_dir = sys.argv[1] if len(sys.argv) > 1 else "out"
os.makedirs(out_dir, exist_ok=True)
api = HfApi()

files, repo = [], None
for r in REPOS:
    try:
        names = api.list_repo_files(r, repo_type="dataset")
    except Exception as e:  # noqa: BLE001
        print(f"skip {r}: {e}")
        continue
    files = [n for n in names if n.endswith(".parquet") and "test" in n.lower()]
    if files:
        repo = r
        break
if not files:
    sys.exit("找不到 Zeroth 測試集 parquet 檔")
print("repo:", repo, "files:", files)

rows = []
for f in files:
    path = hf_hub_download(repo, f, repo_type="dataset")
    table = pq.read_table(path)
    print(f, table.schema)
    for rec in table.to_pylist():
        rows.append(rec)

def uid(rec, i):
    for k in ("id", "utterance_id", "file", "path"):
        if rec.get(k):
            return str(rec[k])
    a = rec.get("audio") or {}
    if isinstance(a, dict) and a.get("path"):
        return os.path.splitext(os.path.basename(a["path"]))[0]
    return f"row{i}"

with open(os.path.join(out_dir, "test_transcripts.tsv"), "w", encoding="utf-8") as fh:
    fh.write("utt_id\tspeaker_id\ttext\n")
    for i, rec in enumerate(rows):
        fh.write(f"{uid(rec, i)}\t{rec.get('speaker_id', '')}\t{rec.get('text', '')}\n")
print("rows:", len(rows))

clips_file = "scripts/zeroth-clips.txt"
if os.path.exists(clips_file):
    want = {}
    for line in open(clips_file, encoding="utf-8"):
        line = line.split("#")[0].strip()
        if line:
            name, utt = line.split()
            want[utt] = name
    os.makedirs("public/audio/listening", exist_ok=True)
    found = 0
    for i, rec in enumerate(rows):
        u = uid(rec, i)
        if u in want:
            a = rec["audio"]
            ext = os.path.splitext(a.get("path") or "x.flac")[1] or ".flac"
            dest = f"public/audio/listening/{want[u]}{ext}"
            with open(dest, "wb") as fh:
                fh.write(a["bytes"])
            found += 1
            print("saved", dest)
    print(f"clips saved {found}/{len(want)}")
    if found != len(want):
        sys.exit(1)
