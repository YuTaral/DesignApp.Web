import type { LegalTexts } from "@/features/legal/types"

/** The About page, in English and Bulgarian. */
export const ABOUT: LegalTexts = {
  en: {
    title: "About DesignApp",
    intro: "DesignApp helps you see a room before you build or buy: design it in 3D, then see it as a real photo.",
    sections: [
      {
        heading: "Why we made it",
        paragraphs: [
          "Imagining how a room will look is hard, and hiring a designer or trying things for real is slow and costly. DesignApp lets anyone build their room, try styles, colors and furniture in minutes, and see a realistic result before spending anything.",
        ],
      },
      {
        heading: "What you can do",
        items: [
          "Build rooms in 3D with walls, windows, doors, furniture and staircases, and put them together on floors.",
          "Turn a 3D room into a realistic photo or a 360° view with AI, in the style and colors you choose.",
          "Upload a photo of a real room and restyle it.",
          "Browse the Gallery of rooms and designs other people shared, and borrow their ideas.",
          "Read the blog for design inspiration and tips.",
        ],
      },
      {
        heading: "How the AI is used",
        paragraphs: [
          "Image models make the photos from your plan and instructions. They are a creative helper, not a measuring tool: results can differ from your plan, so use them as inspiration and check sizes before you buy or build.",
        ],
      },
      {
        heading: "Your data",
        paragraphs: ["Your rooms and photos are private unless you share them. We don't sell your data and don't use advertising cookies. The Privacy Policy explains it all."],
      },
      {
        heading: "Get in touch",
        paragraphs: ["Questions, ideas or problems: write to the address at the end of this page. We read everything."],
      },
    ],
  },
  bg: {
    title: "За DesignApp",
    intro: "DesignApp ви помага да видите стаята, преди да я изградите или купите: проектирайте я в 3D, после я вижте като истинска снимка.",
    sections: [
      {
        heading: "Защо го направихме",
        paragraphs: [
          "Трудно е да си представите как ще изглежда една стая, а наемането на дизайнер или пробите наистина са бавни и скъпи. DesignApp позволява на всеки да изгради стаята си, да пробва стилове, цветове и мебели за минути и да види реалистичен резултат, преди да похарчи каквото и да е.",
        ],
      },
      {
        heading: "Какво можете да правите",
        items: [
          "Изграждайте стаи в 3D със стени, прозорци, врати, мебели и стълбища и ги подреждайте по етажи.",
          "Превръщайте 3D стая в реалистична снимка или 360° изглед с ИИ, в избрания от вас стил и цветове.",
          "Качвайте снимка на истинска стая и я преобразявайте.",
          "Разглеждайте Галерията със стаи и проекти, споделени от други, и вземайте идеи от тях.",
          "Четете блога за вдъхновение и съвети за дизайн.",
        ],
      },
      {
        heading: "Как се използва ИИ",
        paragraphs: [
          "Модели за изображения правят снимките от плана и указанията ви. Те са творчески помощник, а не уред за измерване: резултатите може да се различават от плана ви, затова ги ползвайте като вдъхновение и проверявайте размерите, преди да купувате или строите.",
        ],
      },
      {
        heading: "Вашите данни",
        paragraphs: ["Стаите и снимките ви са лични, освен ако не ги споделите. Не продаваме данните ви и не ползваме рекламни бисквитки. Политиката за поверителност обяснява всичко."],
      },
      {
        heading: "Свържете се с нас",
        paragraphs: ["Въпроси, идеи или проблеми: пишете на адреса в края на тази страница. Четем всичко."],
      },
    ],
  },
}
