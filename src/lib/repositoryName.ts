/** The name GitHub gives a repository: letters without accents, numbers, dots and dashes. */
export function repositoryName(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/æ|ä/g, "ae")
    .replace(/ø|ö/g, "oe")
    .replace(/å/g, "aa")
    .replace(/ü/g, "ue")
    .replace(/ß/g, "ss")
    .normalize("NFD")
    .replace(/\p{Mark}/gu, "")
    .replace(/[^a-z0-9._-]+/g, "-")
    .slice(0, 100)
    .replace(/(\.git)+$/, "")
    .replace(/^[-.]+|[-.]+$/g, "");
}
