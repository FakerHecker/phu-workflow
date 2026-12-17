"""Look up product palettes locally. Ratios cover opaque sRGB text pairs only."""
import argparse
import csv
from pathlib import Path


def luminance(color):
    channels = [int(color[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    linear = [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in channels]
    return sum(c * w for c, w in zip(linear, (0.2126, 0.7152, 0.0722)))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("product", help="English product keywords, e.g. reading tracker")
    args = parser.parse_args()
    terms = args.product.casefold().split()
    if not terms:
        parser.error("Supply a product keyword")
    count = 0
    with Path(__file__).with_name("colors.csv").open(encoding="utf-8", newline="") as source:
        for row in csv.DictReader(source):
            if not all(term in row["Product Type"].casefold() for term in terms):
                continue
            print(row["Product Type"])
            for surface, text in (("Background", "Foreground"), ("Primary", "On Primary"),
                                  ("Accent", "On Accent"), ("Muted", "Muted Foreground")):
                low, high = sorted((luminance(row[surface]), luminance(row[text])))
                ratio = (high + 0.05) / (low + 0.05)
                warning = " below 4.5:1" if ratio < 4.5 else ""
                print(f"  {surface}: {row[surface]} / {row[text]}  {ratio:.2f}:1{warning}")
            count += 1
            if count == 5:
                break
    if not count:
        parser.error("No product match. Try a broader English term or inspect colors.csv.")


if __name__ == "__main__":
    main()
