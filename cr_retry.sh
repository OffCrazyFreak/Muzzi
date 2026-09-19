#!/bin/sh
# Wait out the CodeRabbit rate-limit window, then run the confirming pass.
cd /home/silver/Desktop/Muzzi/.claude/worktrees/pipeline-audit || exit 1
sleep 360
coderabbit review --committed --base main --agent -c AGENTS.md
echo "EXIT=$?"
