import SearchApp from "@/components/SearchApp";
import Intro from "@/components/Intro";
import { getMeta } from "@/lib/search";

export default async function Page() {
  return (
    <>
      <Intro />
      <SearchApp meta={await getMeta()} />
    </>
  );
}
