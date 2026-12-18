import type { LegalTexts } from "./types"

/** The Privacy Policy, in English and Bulgarian. A starting text: have a lawyer review it before the site is published. */
export const PRIVACY: LegalTexts = {
  en: {
    title: "Privacy Policy",
    intro: "This page explains what DesignApp collects about you, why, who it is shared with and the choices you have.",
    sections: [
      {
        heading: "What we collect",
        items: [
          "Account: your email address and a protected form of your password (we never keep the password itself). If you sign in with Google, we receive your email address from Google.",
          "Your content: the photos you upload, the rooms, floors and designs you build, your choices and instructions, and the images and descriptions made from them.",
          "Guests: a cookie with a random id, so your unsaved work is yours while you try the site.",
          "Technical data: your requests are logged by our servers (such as time, address and errors), and we count how many images you make to keep usage fair.",
          "Blog: we count reads and votes on posts.",
        ],
      },
      {
        heading: "Why we use it",
        items: [
          "To provide the service: keep your account and work, make images and show your shared rooms in the gallery.",
          "To keep the service safe and fair: prevent abuse and limit heavy use.",
          "To send you emails you ask for, such as a password reset link. We don't send marketing email.",
        ],
        paragraphs: ["We process your data to perform our agreement with you (the Terms of Use) and for our legitimate interest in running a safe service."],
      },
      {
        heading: "Who we share it with",
        paragraphs: ["We don't sell your data. To make images and descriptions we send your plans, photos and instructions to these services, which process them for us:"],
        items: [
          "Anthropic (Claude), to read photos and write descriptions of rooms.",
          "fal.ai (image models such as FLUX), to make and edit images.",
          "Google, if you choose to sign in with Google.",
          "Our hosting and email providers, who store data and send email for us.",
        ],
      },
      {
        heading: "Public content",
        paragraphs: [
          "Rooms and designs you choose to share appear in the public gallery, with their photos. Anyone can see them until you stop sharing. Everything else is private to your account.",
        ],
      },
      {
        heading: "Cookies and similar storage",
        items: [
          "A sign-in cookie that keeps you signed in (up to 30 days).",
          "A guest cookie with a random id (up to a year).",
          "Your browser's storage, for your language, light or dark theme and choices you are in the middle of making.",
          "We don't use advertising or analytics cookies. These are needed for the site to work, so there is nothing to opt out of.",
        ],
      },
      {
        heading: "How long we keep it",
        items: [
          "Your account and work stay until you delete them or ask us to delete your account.",
          "Unsaved guest rooms are deleted after about a day.",
          "Password reset links work for one hour.",
          "Server logs are kept for a short time for security and fixing errors.",
        ],
      },
      {
        heading: "Your rights",
        paragraphs: [
          "Under the GDPR you can ask to see, correct, export or delete your data, object to how we use it, or withdraw consent where we rely on it. You can delete your rooms, designs and photos yourself at any time. For anything else, write to the address below. You can also complain to your data protection authority (in Bulgaria, the Commission for Personal Data Protection).",
        ],
      },
      {
        heading: "Children",
        paragraphs: ["DesignApp is not meant for people under 16, and we don't knowingly collect their data."],
      },
      {
        heading: "Changes",
        paragraphs: ["We may update this policy. The date at the top shows when it last changed, and we will say so on the site if the change is important."],
      },
      {
        heading: "Contact",
        paragraphs: ["Questions or requests about your data: write to the address at the end of this page."],
      },
    ],
  },
  bg: {
    title: "Политика за поверителност",
    intro: "Тази страница обяснява какво събира DesignApp за вас, защо, с кого го споделя и какъв избор имате.",
    sections: [
      {
        heading: "Какво събираме",
        items: [
          "Профил: имейл адресът ви и защитена форма на паролата (никога не пазим самата парола). Ако влезете с Google, получаваме имейл адреса ви от Google.",
          "Вашето съдържание: снимките, които качвате, стаите, етажите и проектите, които изграждате, изборите и указанията ви, както и изображенията и описанията, направени от тях.",
          "Гости: бисквитка със случаен номер, за да са ваши незапазените ви неща, докато пробвате сайта.",
          "Технически данни: нашите сървъри записват заявките ви (като време, адрес и грешки) и броим колко изображения правите, за да е справедливо ползването.",
          "Блог: броим прочитанията и гласовете за публикациите.",
        ],
      },
      {
        heading: "Защо ги използваме",
        items: [
          "За да предоставяме услугата: да пазим профила и работата ви, да правим изображения и да показваме споделените ви стаи в галерията.",
          "За да е безопасна и справедлива услугата: да предотвратяваме злоупотреби и да ограничаваме прекомерното ползване.",
          "За да ви изпращаме имейли, които искате, като връзка за нова парола. Не изпращаме рекламни имейли.",
        ],
        paragraphs: ["Обработваме данните ви, за да изпълним споразумението с вас (Общите условия) и заради законния ни интерес да поддържаме безопасна услуга."],
      },
      {
        heading: "С кого ги споделяме",
        paragraphs: ["Не продаваме данните ви. За да правим изображения и описания, изпращаме плановете, снимките и указанията ви на тези услуги, които ги обработват за нас:"],
        items: [
          "Anthropic (Claude) — за разчитане на снимки и писане на описания на стаи.",
          "fal.ai (модели за изображения като FLUX) — за правене и редактиране на изображения.",
          "Google — ако изберете да влезете с Google.",
          "Нашите доставчици на хостинг и имейл, които съхраняват данни и изпращат имейли за нас.",
        ],
      },
      {
        heading: "Публично съдържание",
        paragraphs: [
          "Стаите и проектите, които изберете да споделите, се показват в общата галерия заедно със снимките им. Всеки може да ги вижда, докато не спрете споделянето. Всичко останало е лично за профила ви.",
        ],
      },
      {
        heading: "Бисквитки и подобно съхранение",
        items: [
          "Бисквитка за вход, която ви държи влезли (до 30 дни).",
          "Бисквитка за гост със случаен номер (до една година).",
          "Хранилището на браузъра ви — за езика, светлата или тъмната тема и избори, които сте в процес на правене.",
          "Не използваме рекламни или аналитични бисквитки. Тези са нужни, за да работи сайтът, затова няма от какво да се откажете.",
        ],
      },
      {
        heading: "Колко дълго ги пазим",
        items: [
          "Профилът и работата ви остават, докато не ги изтриете или не поискате изтриване на профила.",
          "Незапазените стаи на гости се изтриват след около един ден.",
          "Връзките за нова парола важат един час.",
          "Записите на сървъра се пазят за кратко за сигурност и отстраняване на грешки.",
        ],
      },
      {
        heading: "Вашите права",
        paragraphs: [
          "По ОРЗД можете да поискате да видите, поправите, изнесете или изтриете данните си, да възразите срещу начина, по който ги ползваме, или да оттеглите съгласие там, където се основаваме на него. Можете сами да изтривате стаите, проектите и снимките си по всяко време. За всичко друго пишете на адреса по-долу. Можете да подадете жалба и до органа за защита на данните (в България — Комисията за защита на личните данни).",
        ],
      },
      {
        heading: "Деца",
        paragraphs: ["DesignApp не е предназначен за лица под 16 години и не събираме съзнателно данни за тях."],
      },
      {
        heading: "Промени",
        paragraphs: ["Можем да обновяваме тази политика. Датата най-горе показва кога е променена за последно, а при важна промяна ще го съобщим в сайта."],
      },
      {
        heading: "Контакт",
        paragraphs: ["Въпроси или искания за данните ви: пишете на адреса в края на страницата."],
      },
    ],
  },
}
