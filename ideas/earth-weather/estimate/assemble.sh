# assemble.sh TREE OUT: the page of TREE/web with the data of TREE/docs/trial, as links; then link data/ of this folder as OUT/estimate (absolute paths)
T=$1; O=$2; mkdir -p $O; for f in $T/docs/trial/* $T/web/*; do ln -sfn $f $O/$(basename $f); done; ln -sfn $T/docs/vendor $O/vendor
