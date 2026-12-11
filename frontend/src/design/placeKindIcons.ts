import type { PlaceKind } from "@/core/placeKind";
import type { IconName } from "./components/Icon";

// 세분류 > 아이콘
export const ICON_NAME_BY_PLACE_KIND: Record<PlaceKind, IconName> = {
  attraction: "camera",
  restaurant: "cutlery",
  cafe: "cup",
  bar: "glass",
  market: "basket",
  shopping: "store",
  heritage: "landmark",
  culture: "frame",
  nature: "tree",
  view: "moon",
  street: "signpost",
  accommodation: "bed",
  festival: "sparkles",
  activity: "ticket",
  place: "mapPin",
};

