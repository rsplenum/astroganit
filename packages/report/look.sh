#!/bin/sh
# Makes a report and pictures of its pages: sh look.sh <out folder> <birth no.> <parts> <lang> <style> [dpi]
mkdir -p "$1" && node make.ts "$1/r.pdf" "${2:-0}" "${3:-full}" "${4:-en}" "${5:-north}" && rm -f "$1"/p-*.png && pdftoppm -r "${6:-70}" -png "$1/r.pdf" "$1/p" && ls "$1"
