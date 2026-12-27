import SearchApp from "@/components/SearchApp";
import { getMeta } from "@/lib/search";

export default async function Page() {
  return <SearchApp meta={await getMeta()} />;
}
