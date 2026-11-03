#!/bin/bash
# 批次用 Codex CLI 生背景（已存在的不重生）。用法：bash gen_all.sh
cd "$(dirname "$0")"
run() { n=$1; s=$2; [ -f raw/$n.png ] && return; python "C:/Users/daniel-huang/.claude/skills/topic-short-video/scripts/codex_image.py" --prompt-file prompts/$n.txt --out raw --name $n --size $s > raw/$n.log 2>&1; }
( run bg_sanctuary 1536x1024; run bg_home 1536x1024; run bg_clinic 1536x1024; run bg_v_sky 1024x1536 ) &
( run bg_tech 1536x1024; run bg_stage 1536x1024; run bg_news 1536x1024; run bg_v_street 1024x1536 ) &
( run bg_outdoor 1536x1024; run bg_kids 1536x1024; run bg_library 1536x1024 ) &
( run bg_cafe 1536x1024; run bg_goldhall 1536x1024 ) &
wait
echo ALLDONE > raw/_done.txt
