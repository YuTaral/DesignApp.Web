import type { BlogPost } from "../types"

/** How to: restyle a room from a photo with AI. */
export const post: BlogPost = {
  slug: "restyle-a-room-with-ai",
  topic: "how-to",
  date: "2026-12-08",
  image: "blog-restyle-a-room-with-ai",
  en: {
    title: "How to restyle a room with AI, starting from one photo",
    description: "Upload a photo of your room, pick what to change and see new colors, floors and furniture. A practical guide to getting results you can use.",
    body: [
      { type: "p", text: "You do not have to draw a room to restyle it. Start from a photo of the real room, let the app turn it into a 3D plan and then change things to see the result as realistic photos." },
      { type: "h2", text: "1. Start from a good photo" },
      { type: "p", text: "Use a bright, level photo taken from a corner so two walls and the floor are visible. Our guide on [getting better room photos](/blog/get-better-room-photos) lists the details that matter." },
      { type: "h2", text: "2. Check the plan" },
      { type: "p", text: "The app reads the room's size, doors, windows and main furniture. Correct anything that is off before you change styles, because every new photo follows this plan." },
      { type: "h2", text: "3. Change one thing at a time" },
      { type: "ul", items: [
        "Start with the biggest surfaces: wall color and floor.",
        "Then swap or recolor the main piece, such as the sofa or bed.",
        "Finish with small items: lamps, rugs, plants and art.",
      ] },
      { type: "h2", text: "4. Compare and keep the best" },
      { type: "p", text: "Keep the versions you like as the room's photos and compare them side by side. A change that looked good in your head sometimes does not in the picture, and the reverse is just as common." },
      { type: "tip", text: "Make a copy of the room before a big change, so you can always go back to the original." },
      { type: "p", text: "Ready to try? Open the [room builder](/build) and upload your photo." },
    ],
  },
  bg: {
    title: "Как да рестилизирате стая с AI, започвайки от една снимка",
    description: "Качете снимка на стаята си, изберете какво да промените и вижте нови цветове, подове и мебели. Практическо ръководство за резултати, които можете да ползвате.",
    body: [
      { type: "p", text: "Не е нужно да чертаете стаята, за да я рестилизирате. Започнете от снимка на истинската стая, оставете приложението да я превърне в 3D план и после променяйте неща, за да видите резултата като реалистични снимки." },
      { type: "h2", text: "1. Започнете с добра снимка" },
      { type: "p", text: "Използвайте светла, изправена снимка от ъгъл, така че да се виждат две стени и подът. Нашето ръководство за [по-добри снимки на стая](/blog/get-better-room-photos) изброява детайлите, които имат значение." },
      { type: "h2", text: "2. Проверете плана" },
      { type: "p", text: "Приложението чете размера на стаята, вратите, прозорците и основните мебели. Поправете всичко, което не е точно, преди да сменяте стилове, защото всяка нова снимка следва този план." },
      { type: "h2", text: "3. Променяйте по едно нещо" },
      { type: "ul", items: [
        "Започнете с най-големите повърхности: цвят на стените и под.",
        "После сменете или променете цвета на основния предмет, като дивана или леглото.",
        "Завършете с дребните неща: лампи, килими, растения и картини.",
      ] },
      { type: "h2", text: "4. Сравнете и запазете най-доброто" },
      { type: "p", text: "Запазете версиите, които харесвате, като снимки на стаята, и ги сравнете една до друга. Промяна, която е изглеждала добре в представите ви, понякога не изглежда така на снимката, а обратното е също толкова често." },
      { type: "tip", text: "Направете копие на стаята преди голяма промяна, за да можете винаги да се върнете към оригинала." },
      { type: "p", text: "Готови ли сте? Отворете [конструктора на стаи](/build) и качете снимката си." },
    ],
  },
}
