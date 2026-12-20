import { Helmet } from "react-helmet-async";
import { Button } from "../ui";

// Shown instead of a title that's rated above PG while a Kids profile is in use
const KidsBlocked = () => (
  <div className="flex flex-col items-center gap-3 px-6 pt-40 pb-24 text-center">
    <Helmet>
      <title>Not for Kids profiles · Movie Matrix</title>
    </Helmet>
    <span className="rounded-full bg-mm-accent px-3 py-1 font-display text-xs font-extrabold tracking-wider text-mm-on-accent uppercase">Kids</span>
    <p className="font-display text-2xl font-extrabold text-mm-ink">This one isn't for Kids profiles</p>
    <p className="max-w-md text-mm-muted">It's rated for older viewers. Pick something from the Kids home instead.</p>
    <Button className="mt-2" to="/">
      Back to Kids home
    </Button>
  </div>
);

export default KidsBlocked;
