import type { LegalTexts } from "./types"

/** The Terms of Use, in English and Bulgarian. A starting text: have a lawyer review it before the site is published. */
export const TERMS: LegalTexts = {
  en: {
    title: "Terms of Use",
    intro: "These terms are the agreement between you and DesignApp. By creating an account or using the site you agree to them. If you don't agree, please don't use DesignApp.",
    sections: [
      {
        heading: "What DesignApp is",
        paragraphs: [
          "DesignApp lets you build a room in 3D, turn it into a realistic photo with AI, restyle photos of real rooms, group rooms into floors and designs, and share them in a public gallery.",
        ],
      },
      {
        heading: "Your account",
        items: [
          "You can try the builder as a guest; guest rooms that are never saved are deleted after a day. An account keeps your work.",
          "Give a real email address and keep your password to yourself. You are responsible for what happens under your account.",
          "You must be old enough to agree to these terms where you live, and at least 16.",
        ],
      },
      {
        heading: "Your content",
        paragraphs: ["Photos you upload, rooms you build and the images made from them are your content."],
        items: [
          "You keep ownership of your content. You give DesignApp a limited licence to store it, process it (including sending it to the AI services described in the Privacy Policy) and show it back to you.",
          "If you share a design or room in the gallery, you also let DesignApp show it publicly there until you stop sharing it.",
          "Only upload photos you have the right to use. Don't upload photos of other people, or content that is illegal, hateful, sexual or violates someone's rights.",
          "You can use the images DesignApp makes for you for any purpose, including commercial ones. We can't promise they are free of resemblance to existing works.",
        ],
      },
      {
        heading: "AI results",
        paragraphs: [
          "Images and descriptions are made by AI and may be inaccurate: furniture, colors, proportions and details can differ from your plan or from real products. Treat them as inspiration, not as measured drawings, quotes or professional advice. Check sizes and fit before you buy or build anything.",
        ],
      },
      {
        heading: "Products and links",
        paragraphs: [
          "Some pages link to products sold by other companies. We may earn a commission when you buy through those links, at no extra cost to you. We don't sell those products and aren't responsible for them, their prices or their availability.",
        ],
      },
      {
        heading: "Acceptable use",
        items: [
          "Don't break the law, attack or overload the site, or try to reach other people's data.",
          "Don't use scripts or bots to make images or accounts in bulk, or resell DesignApp's service.",
          "Don't try to make the AI produce harmful content.",
          "We may limit how much you can do in a given hour to keep the service fair and its costs under control.",
        ],
      },
      {
        heading: "Removing content and accounts",
        paragraphs: [
          "You can delete your rooms, designs and photos at any time, and stop sharing in the gallery. We may remove content or close accounts that break these terms. You can ask us to delete your account by writing to the address below.",
        ],
      },
      {
        heading: "Availability and changes",
        paragraphs: [
          "DesignApp is provided as it is. We work to keep it running but can't promise it will always be available or free of mistakes, and features may change or end. We may update these terms; when we make an important change we will say so on the site. Using DesignApp after a change means you accept it.",
        ],
      },
      {
        heading: "Liability",
        paragraphs: [
          "To the extent the law allows, DesignApp is not liable for indirect or lost-profit losses, or for decisions you make based on AI results. Nothing in these terms limits rights you have by law as a consumer, or liability that can't be limited by law.",
        ],
      },
      {
        heading: "Contact",
        paragraphs: ["Questions about these terms: write to the address at the end of this page."],
      },
    ],
  },
  bg: {
    title: "Общи условия",
    intro: "Тези условия са споразумението между вас и DesignApp. Със създаването на профил или използването на сайта ги приемате. Ако не сте съгласни, моля, не използвайте DesignApp.",
    sections: [
      {
        heading: "Какво е DesignApp",
        paragraphs: [
          "DesignApp ви позволява да изградите стая в 3D, да я превърнете в реалистична снимка с помощта на ИИ, да преобразявате снимки на истински стаи, да обединявате стаи в етажи и проекти и да ги споделяте в обща галерия.",
        ],
      },
      {
        heading: "Вашият профил",
        items: [
          "Можете да пробвате конструктора като гост; незапазените стаи на гости се изтриват след един ден. Профилът запазва работата ви.",
          "Посочете истински имейл адрес и пазете паролата си. Вие отговаряте за всичко, което става през профила ви.",
          "Трябва да сте на възраст, на която можете да приемете тези условия там, където живеете, и поне на 16 години.",
        ],
      },
      {
        heading: "Вашето съдържание",
        paragraphs: ["Снимките, които качвате, стаите, които изграждате, и изображенията, направени от тях, са ваше съдържание."],
        items: [
          "Вие запазвате собствеността върху съдържанието си. Давате на DesignApp ограничен лиценз да го съхранява, обработва (включително като го изпраща на услугите с ИИ, описани в Политиката за поверителност) и да ви го показва.",
          "Ако споделите проект или стая в галерията, позволявате на DesignApp да ги показва публично там, докато не спрете споделянето.",
          "Качвайте само снимки, които имате право да използвате. Не качвайте снимки на други хора или съдържание, което е незаконно, омразно, сексуално или нарушава чужди права.",
          "Изображенията, които DesignApp прави за вас, можете да използвате за всякакви цели, включително търговски. Не можем да обещаем, че не приличат на съществуващи произведения.",
        ],
      },
      {
        heading: "Резултати от ИИ",
        paragraphs: [
          "Изображенията и описанията се правят от ИИ и може да са неточни: мебелите, цветовете, пропорциите и детайлите могат да се различават от плана ви или от истинските продукти. Приемайте ги като вдъхновение, а не като измерени чертежи, оферти или професионален съвет. Проверявайте размерите и съвместимостта, преди да купувате или строите.",
        ],
      },
      {
        heading: "Продукти и връзки",
        paragraphs: [
          "Някои страници водят към продукти, продавани от други фирми. Може да получим комисиона, ако купите през тези връзки, без допълнителна цена за вас. Ние не продаваме тези продукти и не отговаряме за тях, цените или наличността им.",
        ],
      },
      {
        heading: "Допустимо ползване",
        items: [
          "Не нарушавайте закона, не атакувайте и не претоварвайте сайта и не се опитвайте да достъпвате чужди данни.",
          "Не използвайте скриптове или ботове за масово правене на изображения или профили и не препродавайте услугата на DesignApp.",
          "Не се опитвайте да накарате ИИ да създава вредно съдържание.",
          "Можем да ограничаваме колко можете да правите за определен час, за да е справедлива услугата и разходите ѝ под контрол.",
        ],
      },
      {
        heading: "Премахване на съдържание и профили",
        paragraphs: [
          "Можете да изтриете стаите, проектите и снимките си по всяко време и да спрете споделянето в галерията. Можем да премахнем съдържание или да закрием профили, които нарушават тези условия. Можете да поискате изтриване на профила си, като пишете на адреса по-долу.",
        ],
      },
      {
        heading: "Наличност и промени",
        paragraphs: [
          "DesignApp се предоставя във вида, в който е. Стараем се да работи, но не можем да обещаем, че винаги ще е достъпен или без грешки, а функциите може да се променят или да отпаднат. Можем да обновяваме тези условия; при важна промяна ще го съобщим в сайта. Ако продължите да ползвате DesignApp след промяна, я приемате.",
        ],
      },
      {
        heading: "Отговорност",
        paragraphs: [
          "Доколкото законът позволява, DesignApp не носи отговорност за непреки вреди или пропуснати ползи, нито за решения, взети въз основа на резултати от ИИ. Нищо в тези условия не ограничава правата, които имате по закон като потребител, нито отговорност, която не може да бъде ограничена по закон.",
        ],
      },
      {
        heading: "Контакт",
        paragraphs: ["Въпроси за тези условия: пишете на адреса в края на страницата."],
      },
    ],
  },
}
