// Publication dates are calendar days, independent of the reader's time zone.
const publicationDate = new Intl.DateTimeFormat("en-US", {
  dateStyle: "long",
  timeZone: "UTC",
});

const month = new Intl.DateTimeFormat("en-US", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

export function formatMonth(day: string) {
  return month.format(new Date(day));
}

export function formatDate(day: string) {
  return publicationDate.format(new Date(day));
}
