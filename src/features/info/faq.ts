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
        heading: "Build a room",
        paragraphs: ["Start in the Builder: pick a starting point, set the walls and floor, and your room opens on the plan."],
        story: "build-room",
        items: [
          "Choose how to start: Empty, a Suggested layout with doors, windows and furniture, or Automatic.",
          "Press Next.",
          "Set the walls: size, height and color.",
          "Pick the floor material and color, then open the room.",
          "Your room is ready to edit on the plan.",
        ],
      },
      {
        heading: "Change the floor and walls",
        paragraphs: ["The panel on the right sets how the room looks. Nothing is selected: it is the room's."],
        story: "style-room",
        items: [
          "Pick the floor type: wooden planks, parquet, tiles, stone, concrete, carpet or vinyl.",
          "Choose the floor's color, and its material or tile shape.",
          "Open the Wall tab to dress the walls.",
          "Choose the wall finish (paint, wallpaper, brick, wood panels or tiles) and its color.",
          "The room updates at once, and everything is saved by itself.",
        ],
      },
      {
        heading: "Add furniture",
        paragraphs: ["The list on the left has the objects that fit the room. Each one comes in several types and styles."],
        story: "add-furniture",
        items: [
          "Click an object in the list.",
          "Choose its type, material and style: the 3D preview shows each one.",
          "Pick its color and set its size, then add it.",
          "It appears on the plan. Drag it where you want it.",
          "To change it later, click it on the plan and edit its type, style, color and size.",
        ],
      },
      {
        heading: "Build a whole floor",
        paragraphs: ["In My designs, a design holds floors, and a floor holds rooms. Start a floor from a ready home and every room is made for you, in one style."],
        story: "new-floor",
        items: [
          "Open a design in the Builder and press New floor.",
          "Choose a home: a studio, a one- or two-bedroom apartment, a family home or an empty floor.",
          "Pick a color style, or open Customize colors to set each color yourself.",
          "Choose the layout: Suggested (doors, windows and furniture), Doors and windows only, or Empty. Then create the floor.",
          "The rooms are placed side by side, joined by doors. Drag them to rearrange, or choose one to open it.",
          "Switch to Orbit to look around the whole floor, walk inside a room, or see all floors stacked.",
        ],
      },
      {
        heading: "Make a photo",
        paragraphs: ["Turn the 3D room into a realistic photo in the style you choose."],
        story: "make-photo",
        items: [
          "Press Generate photo.",
          "Choose a style and confirm.",
          "The photo opens. Download it, change it with AI or share it.",
        ],
      },
      {
        heading: "Restyle a photo of a real room",
        paragraphs: ["No 3D needed: upload a picture of your room and see it in a new style."],
        story: "redesign",
        items: [
          "Upload a photo of a real room.",
          "Choose the room type, a style and a color palette.",
          "Press Redesign to see the room in the new style.",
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
        heading: "Изградете стая",
        paragraphs: ["Започнете от Конструктора: изберете начало, задайте стените и пода и стаята ви се отваря на плана."],
        story: "build-room",
        items: [
          "Изберете как да започнете: Празна, Предложена подредба с врати, прозорци и мебели, или Автоматично.",
          "Натиснете Напред.",
          "Задайте стените: размер, височина и цвят.",
          "Изберете материал и цвят на пода, после отворете стаята.",
          "Стаята ви е готова за редактиране на плана.",
        ],
      },
      {
        heading: "Променете пода и стените",
        paragraphs: ["Панелът вдясно задава как изглежда стаята. Когато нищо не е избрано, той е за стаята."],
        story: "style-room",
        items: [
          "Изберете вид под: дървени дъски, паркет, плочки, камък, бетон, мокет или винил.",
          "Изберете цвят на пода, както и материал или форма на плочките.",
          "Отворете раздела Стена, за да оформите стените.",
          "Изберете покритие на стената (боя, тапет, тухла, дървени панели или плочки) и цвят.",
          "Стаята се променя веднага, а всичко се запазва автоматично.",
        ],
      },
      {
        heading: "Добавете мебели",
        paragraphs: ["Списъкът вляво съдържа обектите, които подхождат на стаята. Всеки има няколко вида и стила."],
        story: "add-furniture",
        items: [
          "Щракнете върху обект от списъка.",
          "Изберете вид, материал и стил: 3D прегледът показва всеки от тях.",
          "Изберете цвят и задайте размер, после го добавете.",
          "Появява се на плана. Преместете го, където искате.",
          "За да го промените по-късно, щракнете върху него на плана и сменете вида, стила, цвета и размера.",
        ],
      },
      {
        heading: "Изградете цял етаж",
        paragraphs: ["В Моите проекти проектът съдържа етажи, а етажът съдържа стаи. Започнете етаж от готов дом и всички стаи се създават вместо вас, в един стил."],
        story: "new-floor",
        items: [
          "Отворете проект в Конструктора и натиснете Нов етаж.",
          "Изберете дом: студио, двустаен или тристаен апартамент, семейна къща или празен етаж.",
          "Изберете цветови стил или отворете Променете цветовете, за да зададете всеки цвят сами.",
          "Изберете подредба: Предложена (врати, прозорци и мебели), Само врати и прозорци или Празна. После създайте етажа.",
          "Стаите се поставят една до друга, свързани с врати. Влачете ги, за да ги подредите, или изберете една, за да я отворите.",
          "Превключете на Орбита, за да огледате целия етаж, да се разходите в стая или да видите всички етажи един върху друг.",
        ],
      },
      {
        heading: "Направете снимка",
        paragraphs: ["Превърнете 3D стаята в реалистична снимка в избрания от вас стил."],
        story: "make-photo",
        items: [
          "Натиснете Генерирай снимка.",
          "Изберете стил и потвърдете.",
          "Снимката се отваря. Изтеглете я, променете я с ИИ или я споделете.",
        ],
      },
      {
        heading: "Преобразете снимка на истинска стая",
        paragraphs: ["Без 3D: качете снимка на стаята си и я вижте в нов стил."],
        story: "redesign",
        items: [
          "Качете снимка на истинска стая.",
          "Изберете вида стая, стил и цветова палитра.",
          "Натиснете Преобразяване, за да видите стаята в новия стил.",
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
