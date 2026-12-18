import type { LegalTexts } from "@/features/legal/types"

/** The FAQ and "how it works" page, in English and Bulgarian. */
export const FAQ: LegalTexts = {
  en: {
    title: "How it works",
    intro: "From an empty room to a realistic photo in a few steps, and answers to the questions people ask most.",
    sections: [
      {
        heading: "The steps",
        items: [
          "Build: in the Builder, draw your room's walls, then place windows, doors, furniture and even a staircase, and choose colors and materials.",
          "Photograph: pick a style and DesignApp turns your 3D room into a realistic photo, or a 360° view you can look around in.",
          "Change: swap the style or palette, or restyle the photo again until you like it.",
          "Or start from a photo: in Redesign, upload a picture of a real room and see it in a new style.",
          "Group and share: put rooms on floors, keep them in My designs, and share the ones you like in the Gallery.",
        ],
      },
      {
        heading: "Do I need an account?",
        paragraphs: ["You can try the Builder as a guest. Rooms you never save are deleted after about a day, so create an account to keep your work and to make photos."],
      },
      {
        heading: "Is it free?",
        paragraphs: ["Creating an account is free. Making images uses AI, which has a real cost, so the number you can make in an hour is limited to keep the service fair."],
      },
      {
        heading: "Which photos can I upload?",
        paragraphs: ["JPG, PNG or WebP, up to 15 MB. On a phone you can also take a photo with the camera. Use a bright, straight-on picture of one room for the best result."],
      },
      {
        heading: "Why does the photo not match my plan exactly?",
        paragraphs: [
          "The pictures are made by AI, so furniture, colors and small details can differ from your 3D room. DesignApp guides the AI with your layout to keep it close, but treat the result as inspiration, not a measured drawing. Check sizes before you buy anything.",
        ],
      },
      {
        heading: "Who sees my rooms and photos?",
        paragraphs: ["Only you, until you choose to share something in the Gallery. You can stop sharing or delete anything at any time. Read the Privacy Policy for how your data is handled."],
      },
      {
        heading: "Can I use the images?",
        paragraphs: ["Yes, the images made for you are yours to use, including for work. See the Terms of Use for the details."],
      },
      {
        heading: "Something went wrong. What now?",
        paragraphs: ["Try again after a moment; busy moments or the hourly limit can pause image making. If it keeps happening, write to us at the address at the end of the Privacy Policy or Terms of Use."],
      },
    ],
  },
  bg: {
    title: "Как работи",
    intro: "От празна стая до реалистична снимка в няколко стъпки, и отговори на най-честите въпроси.",
    sections: [
      {
        heading: "Стъпките",
        items: [
          "Изградете: в Конструктора начертайте стените на стаята си, после поставете прозорци, врати, мебели и дори стълбище и изберете цветове и материали.",
          "Снимайте: изберете стил и DesignApp превръща 3D стаята ви в реалистична снимка или в 360° изглед, в който можете да се оглеждате.",
          "Променете: сменете стила или палитрата или преобразете снимката отново, докато ви хареса.",
          "Или започнете от снимка: в Преобразяване качете снимка на истинска стая и я вижте в нов стил.",
          "Групирайте и споделяйте: подредете стаите по етажи, пазете ги в Моите проекти и споделяйте любимите си в Галерията.",
        ],
      },
      {
        heading: "Трябва ли ми профил?",
        paragraphs: ["Можете да пробвате Конструктора като гост. Стаите, които не запазите, се изтриват след около един ден, затова създайте профил, за да пазите работата си и да правите снимки."],
      },
      {
        heading: "Безплатно ли е?",
        paragraphs: ["Създаването на профил е безплатно. Правенето на изображения използва ИИ, което струва реални пари, затова броят, който можете да направите за час, е ограничен, за да е справедлива услугата."],
      },
      {
        heading: "Какви снимки мога да качвам?",
        paragraphs: ["JPG, PNG или WebP до 15 MB. На телефон можете да снимате и с камерата. За най-добър резултат ползвайте светла снимка на една стая, направена права отпред."],
      },
      {
        heading: "Защо снимката не съвпада точно с плана ми?",
        paragraphs: [
          "Картинките се правят от ИИ, затова мебелите, цветовете и дребните детайли може да се различават от вашата 3D стая. DesignApp води ИИ с вашата подредба, за да остане близо до нея, но приемайте резултата като вдъхновение, а не като измерен чертеж. Проверявайте размерите, преди да купувате.",
        ],
      },
      {
        heading: "Кой вижда стаите и снимките ми?",
        paragraphs: ["Само вие, докато не решите да споделите нещо в Галерията. Можете да спрете споделянето или да изтриете всичко по всяко време. В Политиката за поверителност четете как се обработват данните ви."],
      },
      {
        heading: "Мога ли да ползвам изображенията?",
        paragraphs: ["Да, изображенията, направени за вас, са ваши за ползване, включително за работа. Подробности има в Общите условия."],
      },
      {
        heading: "Нещо се обърка. Какво да правя?",
        paragraphs: ["Опитайте пак след малко; натоварени моменти или часовият лимит могат да спрат правенето на изображения. Ако продължава, пишете ни на адреса в края на Политиката за поверителност или Общите условия."],
      },
    ],
  },
}
