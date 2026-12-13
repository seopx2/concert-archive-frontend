export const EXPENSE_LABELS = {
  TICKET: "티켓비",
  TRANSPORT: "교통/숙박",
  GOODS: "굿즈/MD",
  CAFE_FOOD: "식음료/생카",
  ETC: "기타",
};

export const CATEGORY_LABELS = {
  CONCERT: "콘서트",
  FESTIVAL: "페스티벌",
  MUSICAL: "뮤지컬/연극",
  EVENT: "부대행사",
};

export const INITIAL_FORM = {
  category: "CONCERT",
  title: "",
  artist_or_work: "",
  visited_date: new Date().toISOString().slice(0, 10),
  venue_name: "",
  venue_region: "서울",
  seat_info: "",
  memo: "",
};

export const INITIAL_EXPENSES = [
  { expense_type: "TICKET", amount: "", description: "" },
];