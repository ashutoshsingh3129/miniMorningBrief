interface Props {
  date?: string;
  latestDate?: string;
}

/** A plain GET form: choosing a date loads /?date=YYYY-MM-DD, which can be bookmarked. */
export function DatePicker({ date, latestDate }: Props) {
  return (
    <form className="date-picker" action="/">
      <label htmlFor="date">Brief date</label>
      {/* The key resets the field when the page moves to another date. */}
      <input key={date} id="date" type="date" name="date" defaultValue={date} max={latestDate} required />
      <button type="submit">Show</button>
    </form>
  );
}
