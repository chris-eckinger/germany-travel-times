// The names in what a visitor gives to others: as in the list, but without a house number.
// The address search says street and number apart, so for its results nothing is guessed: { street, number } of the result (search.js) stays with the place.
// A name that the visitor typed stays as it is: "Terminal 2" and "Place du 8 Mai 1945" are no addresses. Places the search found before the page kept their street only have
// { town, district }, or nothing if they are older still; those with a town go by the text. There a number counts as a house number at the start of a part ("5 rue X"), at the
// end of a part ("Parkweg 5"), before a further word with a capital ("Am Markt 5 Bonn") and right after a word for a street ("Hauptstr.5 bei Oma"), with whatever
// stairs, floor or flat follows it in the usual ways of writing ("12 bis", "5/B", "123-II", "123 hs", "12 B 34"). No text of the page promises that this finds all.
const LETTER = "(?![\\p{L}\\d])", MORE = "(?:bis|ter|quater|hs|huis|[ivxIVX]+|[a-zA-Z])" + LETTER;
const NUMBER = "\\d+(?:\\s?" + MORE + ")?(?:\\s?[-\u2013/+]\\s?(?:\\d+\\s?)?(?:" + MORE + ")?)*(?:\\s\\d+(?:/\\d+)?" + LETTER + ")?(?:\\.?\\s[IVX]+/\\d+|(?:\\s\\p{Ll}{1,3}\\.\\s?\\d+)+)?";
const STREET = "(?:str\\.?|stra(?:\u00df|ss)e|weg|platz|allee|gasse|ring|damm|ufer|chaussee|street|road|avenue|laan|straat|gracht|gade|vej|gatan|v\u00e4gen|gata|veien|ulice|ulica|utca|katu|tie)";
const AT_START = new RegExp("(^|[(;:\u00b7,]\\s*)" + NUMBER + ",?\\s+(?=\\D)", "gu"), AT_END = new RegExp("(\\p{L}\\d{0,2}\\.?)\\s+" + NUMBER + "\\.?(?=\\s*(?:[,;()\u00b7]|[-\u2013]\\s|$))", "gu");
// After an article a number belongs to the name of the street: "Place du 8 Mai 1945".
const BEFORE_A_WORD = new RegExp("(?<!(?:^|\\s)(?:du|des|de|del|della|dem|der))(?<=\\p{L}\\.?)\\s+" + NUMBER + "(?=\\s+\\p{Lu})", "gu"), AFTER_STREET = new RegExp("(" + STREET + ")\\s*" + NUMBER + "(?!\\d)(?:\\.(?=\\s*(?:[,;()]|$)))?", "giu");
export function withoutNumber(name, { street = "", number = "", town = "" } = {}) {
  if (!street && !town) return name;
  if (street && !number) return name;
  const said = street + " " + number; if (street && name.includes(said)) return name.replaceAll(said, () => street);
  return name.replace(AT_START, "$1").replace(AFTER_STREET, "$1").replace(AT_END, "$1").replace(BEFORE_A_WORD, "").trim();
}
