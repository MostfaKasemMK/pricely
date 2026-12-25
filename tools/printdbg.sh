#!/bin/bash
set -u
PORT=${PORT:-8882}
python3 -m http.server "$PORT" --directory /workspace/pricely/dist-single >/dev/null 2>&1 &
SERVER=$!
sleep 1
URL="http://127.0.0.1:$PORT/index.html" node tools/print-debug.mjs "$@"
STATUS=$?
kill $SERVER 2>/dev/null
wait $SERVER 2>/dev/null
exit $STATUS
