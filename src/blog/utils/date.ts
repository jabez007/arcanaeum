// Publication dates are calendar days, independent of the reader's time zone.
const publicationDate = new Intl.DateTimeFormat("en-US", {
  dateStyle: "long",
  timeZone: "UTC",
});

export function formatDate(day: string) {
  return publicationDate.format(new Date(day));
}
