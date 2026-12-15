import type { BlogPost } from "../types"

/** Design patterns: the 60-30-10 color rule. */
export const post: BlogPost = {
  slug: "sixty-thirty-ten-color-rule",
  topic: "design-patterns",
  date: "2026-12-10",
  image: "blog-sixty-thirty-ten-color-rule",
  en: {
    title: "The 60-30-10 color rule, and how to use it in any room",
    description: "A simple way to pick colors that work together: one dominant color, one supporting color and one accent. Here is how to apply it, with examples.",
    body: [
      { type: "p", text: "Rooms that look calm and put together almost always follow the same quiet pattern: one color does most of the work, a second supports it, and a third adds a little spark. Designers call it the 60-30-10 rule, and it is the easiest way to stop a room from feeling busy or flat." },
      { type: "h2", text: "What the numbers mean" },
      { type: "ul", items: [
        "60%: the dominant color. Walls, large rugs and big pieces of furniture. It sets the mood and should be the calmest of the three.",
        "30%: the secondary color. Upholstery, curtains, a feature wall or the bed linen. It adds depth and contrast to the main color.",
        "10%: the accent. Cushions, art, a lamp, a vase. It is the color your eye lands on first, so it can be bolder.",
      ] },
      { type: "h2", text: "How to choose the three colors" },
      { type: "p", text: "Start with what you cannot change: the floor, a fixed kitchen worktop or a sofa you already own. Those are usually part of your 60 or your 30. Then choose a dominant color that suits the light in the room. North-facing rooms feel cooler, so warm whites and soft beiges help; bright south-facing rooms can carry deeper or cooler tones." },
      { type: "p", text: "For the secondary color, move one step along the color wheel or go darker or lighter in the same family. For the accent, pick something with more contrast: terracotta against sage, mustard against navy, or a deep green against warm white." },
      { type: "tip", text: "Neutrals count. White, grey, black and natural wood can fill the 60 or the 30, which leaves the accent to carry the color." },
      { type: "h2", text: "Common mistakes" },
      { type: "ul", items: [
        "Splitting the room into three equal parts. Equal shares compete; unequal ones feel balanced.",
        "Using the accent everywhere. Repeat it two or three times across the room instead of in one spot.",
        "Forgetting texture. Two pieces in the same color can still look different in wood, linen and metal, and that variety keeps a limited palette interesting.",
      ] },
      { type: "h2", text: "Try it before you paint" },
      { type: "p", text: "The rule is easiest to judge by eye. In the [room builder](/build) you can draw your room, change the wall and furniture colors in a few clicks and look at it as a photo, so you can compare two or three palettes before you buy a single tin of paint." },
    ],
  },
  bg: {
    title: "Правилото 60-30-10 за цветовете и как да го приложите във всяка стая",
    description: "Лесен начин да подберете цветове, които си пасват: един основен, един допълващ и един акцент. Ето как да го приложите, с примери.",
    body: [
      { type: "p", text: "Стаите, които изглеждат спокойни и завършени, почти винаги следват един и същ тих модел: един цвят върши голямата част от работата, втори го подкрепя, а трети добавя искра. Дизайнерите го наричат правило 60-30-10 и това е най-лесният начин стаята да не изглежда нито претрупана, нито безлична." },
      { type: "h2", text: "Какво означават числата" },
      { type: "ul", items: [
        "60%: основният цвят. Стени, големи килими и едри мебели. Той задава настроението и трябва да е най-спокойният от трите.",
        "30%: допълващият цвят. Тапицерия, пердета, акцентна стена или спално бельо. Добавя дълбочина и контраст към основния.",
        "10%: акцентът. Възглавници, картини, лампа, ваза. Това е цветът, който окото вижда първо, затова може да е по-смел.",
      ] },
      { type: "h2", text: "Как да изберете трите цвята" },
      { type: "p", text: "Започнете с онова, което не можете да промените: пода, фиксиран кухненски плот или диван, който вече имате. Обикновено те са част от вашите 60 или 30. После изберете основен цвят, който пасва на светлината в стаята. Стаите с изглед на север са по-студени, затова помагат топли бели и меки бежови тонове; ярките южни стаи понасят по-наситени или по-студени нюанси." },
      { type: "p", text: "За допълващия цвят се придвижете една стъпка по цветния кръг или го изберете по-тъмен или по-светъл от същото семейство. За акцента изберете нещо с повече контраст: теракота до градинско зелено, горчица до тъмносиньо или наситено зелено до топло бяло." },
      { type: "tip", text: "Неутралните цветове се броят. Бяло, сиво, черно и естествено дърво могат да заемат 60 или 30, а акцентът остава да носи цвета." },
      { type: "h2", text: "Чести грешки" },
      { type: "ul", items: [
        "Разделяне на стаята на три равни части. Равните дялове се състезават помежду си; неравните изглеждат уравновесени.",
        "Акцент навсякъде. По-добре го повторете два-три пъти из стаята, вместо на едно място.",
        "Забравена текстура. Два предмета в един цвят изглеждат различно в дърво, лен и метал, а това разнообразие държи ограничената палитра интересна.",
      ] },
      { type: "h2", text: "Опитайте, преди да боядисате" },
      { type: "p", text: "Правилото се преценява най-лесно с поглед. В [конструктора на стаи](/build) можете да начертаете стаята си, да смените цветовете на стените и мебелите с няколко клика и да я видите като снимка, така че да сравните две-три палитри, преди да купите и една кутия боя." },
    ],
  },
}
