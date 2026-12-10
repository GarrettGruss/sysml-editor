t () 
{ 
    out=$($S tool "$1" --args "$2" --format json 2>&1);
    if echo "$out" | grep -q '"ok":true'; then
        echo "ok $(echo "$out" | grep -o '"qualifiedName":"[^"]*"' | head -1)";
    else
        echo "FAIL $1 $2";
        echo "$out" | head -c 500;
    fi
}
