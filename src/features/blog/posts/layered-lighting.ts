import type { BlogPost } from "../types"

/** Design patterns: layered lighting. */
export const post: BlogPost = {
  slug: "layered-lighting",
  topic: "design-patterns",
  date: "2026-11-18",
  image: "blog-layered-lighting",
  en: {
    title: "Layered lighting: ambient, task and accent light in every room",
    description: "One ceiling light rarely flatters a room. Learn the three layers of light and how to combine them in a living room, kitchen or bedroom.",
    body: [
      { type: "p", text: "Designers rarely rely on a single ceiling light. They combine three layers, each with its own job, and the room feels warmer, deeper and easier to use." },
      { type: "h2", text: "Ambient light: the base" },
      { type: "p", text: "Ambient light fills the room evenly. It comes from ceiling lights, a pendant or wall lights. Choose a warm white, around 2700 to 3000 kelvin, for living areas and bedrooms, and put it on a dimmer so you can lower it in the evening." },
      { type: "h2", text: "Task light: where you work" },
      { type: "p", text: "Task light is focused on an activity: under-cabinet lights over a kitchen counter, a reading lamp next to the sofa, a light above the bathroom mirror. Put it where it does not cast your own shadow on the work." },
      { type: "h2", text: "Accent light: the mood" },
      { type: "p", text: "Accent light picks out something you like: a picture, a plant, a textured wall or a shelf. It does not need to be bright; it adds depth and gives the eye places to rest." },
      { type: "ul", items: [
        "Living room: a ceiling or pendant light, two lamps at seat height and one accent.",
        "Kitchen: ceiling light, under-cabinet strips and pendants over an island.",
        "Bedroom: soft ceiling light, a bedside lamp on each side and a dim accent.",
      ] },
      { type: "tip", text: "Aim for at least three light sources at different heights in any room you use in the evening." },
      { type: "p", text: "Add ceiling lights, lamps and wall lights in the [room builder](/build) and compare the room in the photo to see how the layers work together." },
    ],
  },
  bg: {
    title: "Многослойно осветление: общо, работно и акцентно във всяка стая",
    description: "Една таванна лампа рядко подхожда на стаята. Научете трите слоя светлина и как да ги съчетаете в хол, кухня или спалня.",
    body: [
      { type: "p", text: "Дизайнерите рядко разчитат на една таванна лампа. Те съчетават три слоя, всеки със своя задача, и стаята изглежда по-топла, по-дълбока и по-удобна за ползване." },
      { type: "h2", text: "Общо осветление: основата" },
      { type: "p", text: "Общата светлина изпълва стаята равномерно. Идва от таванни лампи, пендел или стенни лампи. Изберете топла бяла светлина, около 2700 до 3000 келвина, за дневни и спални и я свържете към димер, за да я намалявате вечер." },
      { type: "h2", text: "Работно осветление: където работите" },
      { type: "p", text: "Работната светлина е насочена към дейност: LED лента под шкафовете над кухненския плот, лампа за четене до дивана, светлина над огледалото в банята. Поставете я така, че да не хвърля собствената ви сянка върху работата." },
      { type: "h2", text: "Акцентно осветление: настроението" },
      { type: "p", text: "Акцентната светлина откроява нещо, което харесвате: картина, растение, текстурна стена или рафт. Не е нужно да е ярка; добавя дълбочина и дава на окото места за почивка." },
      { type: "ul", items: [
        "Хол: таванна лампа или пендел, две лампи на височината на седящия и един акцент.",
        "Кухня: таванна лампа, лента под шкафовете и пендели над остров.",
        "Спалня: мека таванна светлина, нощна лампа от всяка страна и приглушен акцент.",
      ] },
      { type: "tip", text: "Стремете се към поне три източника на светлина на различна височина във всяка стая, която ползвате вечер." },
      { type: "p", text: "Добавете таванни лампи, лампиони и стенни лампи в [конструктора на стаи](/build) и сравнете стаята на снимка, за да видите как слоевете работят заедно." },
    ],
  },
}
