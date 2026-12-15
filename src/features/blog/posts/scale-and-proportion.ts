import type { BlogPost } from "../types"

/** Design patterns: scale and proportion. */
export const post: BlogPost = {
  slug: "scale-and-proportion",
  topic: "design-patterns",
  date: "2026-11-12",
  image: "blog-scale-and-proportion",
  en: {
    title: "Scale and proportion: choose furniture that fits the room",
    description: "Furniture that is too big crowds a room and furniture that is too small looks lost. These simple measurements help you pick the right size.",
    body: [
      { type: "p", text: "Scale is how big a piece is compared with the room; proportion is how the pieces compare with each other. Get them right and a room feels comfortable even before you choose a single color." },
      { type: "h2", text: "Leave space to move" },
      { type: "ul", items: [
        "About 90 cm for the main walkways.",
        "About 45 cm between a sofa and the coffee table.",
        "At least 60 cm to open drawers and wardrobe doors.",
        "Around 100 cm in front of kitchen cabinets.",
      ] },
      { type: "h2", text: "Match the pieces to each other" },
      { type: "p", text: "A coffee table about two thirds the length of the sofa looks right. A rug should be big enough that at least the front legs of the sofa and chairs sit on it. Side tables are best at or just below the arm height of the seat they serve." },
      { type: "h2", text: "Mind the vertical space too" },
      { type: "p", text: "Tall pieces draw the eye up and make a low ceiling feel higher. A wall of one tall bookcase can look better than many small shelves. Hang curtains close to the ceiling, not just above the window." },
      { type: "tip", text: "Measure first, then draw the piece at its real size in the plan. If it looks crowded there, it will be crowded at home." },
      { type: "p", text: "Use the [room builder](/build) to try different sizes of the same sofa or table and see which one belongs." },
    ],
  },
  bg: {
    title: "Мащаб и пропорции: изберете мебели, които пасват на стаята",
    description: "Прекалено големите мебели претъпкват стаята, а прекалено малките изглеждат загубени. Тези прости мерки ви помагат да изберете правилния размер.",
    body: [
      { type: "p", text: "Мащабът е колко голям е предметът спрямо стаята; пропорциите са как предметите се отнасят един към друг. Когато са правилни, стаята е удобна още преди да сте избрали цвят." },
      { type: "h2", text: "Оставете място за движение" },
      { type: "ul", items: [
        "Около 90 см за основните пътеки.",
        "Около 45 см между дивана и холната масичка.",
        "Поне 60 см за отваряне на чекмеджета и врати на гардероб.",
        "Около 100 см пред кухненските шкафове.",
      ] },
      { type: "h2", text: "Съобразявайте предметите помежду им" },
      { type: "p", text: "Холна масичка с около две трети от дължината на дивана изглежда правилно. Килимът трябва да е достатъчно голям, за да стоят поне предните крака на дивана и фотьойлите върху него. Страничните маси са най-добре на височината на подлакътника или малко под него." },
      { type: "h2", text: "Мислете и за височината" },
      { type: "p", text: "Високите предмети привличат погледа нагоре и карат ниския таван да изглежда по-висок. Една стена с висока библиотека може да изглежда по-добре от много малки рафтове. Закачайте пердетата близо до тавана, а не само над прозореца." },
      { type: "tip", text: "Първо измерете, после начертайте предмета в реалния му размер в плана. Ако там изглежда претъпкано, така ще е и у дома." },
      { type: "p", text: "Използвайте [конструктора на стаи](/build), за да пробвате различни размери на един и същ диван или маса и да видите кой си пасва." },
    ],
  },
}
