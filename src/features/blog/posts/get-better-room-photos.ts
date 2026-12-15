import type { BlogPost } from "../types"

/** How to: get better results from a room photo and the generated photos. */
export const post: BlogPost = {
  slug: "get-better-room-photos",
  topic: "how-to",
  date: "2026-11-30",
  image: "blog-get-better-room-photos",
  en: {
    title: "How to get better results from your room photos",
    description: "Tips for taking a photo the app can read well, and for steering the generated photos: light, angle, one change at a time and honest sizes.",
    body: [
      { type: "p", text: "The app can read a photo of your room into a 3D plan and turn a plan into realistic photos. Like any tool, it gives better results when you feed it better input. These habits make a visible difference." },
      { type: "h2", text: "Taking a photo to upload" },
      { type: "ul", items: [
        "Stand in a corner and shoot towards the opposite corner, so two walls and the floor are visible.",
        "Hold the phone at chest height and keep it level, without tilting up or down.",
        "Switch on the lights and open the curtains. Even, bright light shows edges and colors.",
        "Tidy the floor. The fewer loose objects, the clearer the room's shape.",
        "Use a regular photo, not a panorama or an extreme wide-angle lens.",
      ] },
      { type: "h2", text: "Check the plan before you generate photos" },
      { type: "p", text: "After the app reads your photo, look at the plan. Move any door, window or piece of furniture that is in the wrong place and correct the room's size. Everything you generate afterwards follows this plan, so a minute here saves many retries." },
      { type: "h2", text: "Steering the generated photos" },
      { type: "ul", items: [
        "Pick the views you actually need, such as the view from the door, instead of every angle.",
        "Choose a style and palette first, then refine. Big changes are easier to judge than many small ones.",
        "Change one thing at a time: floor, then wall color, then a piece of furniture. You will see what each change did.",
        "Describe changes in plain words, for example \"warmer wooden floor\" or \"darker green sofa\".",
      ] },
      { type: "tip", text: "If a result looks wrong, look at the plan first. A mismeasured wall or a missing window in the plan shows up as a strange photo." },
      { type: "h2", text: "Keep the good ones" },
      { type: "p", text: "Choose the photo you like best as the room's main photo and keep the others for comparison. Add the room to a design so you can find it later, and share it to the [gallery](/library) if you want to show it. When you are ready to start a new room, open the [room builder](/build) or upload another photo." },
    ],
  },
  bg: {
    title: "Как да получите по-добри резултати от снимките на стаята си",
    description: "Съвети как да направите снимка, която приложението чете добре, и как да насочвате генерираните снимки: светлина, ъгъл, по една промяна наведнъж и точни размери.",
    body: [
      { type: "p", text: "Приложението може да прочете снимка на стаята ви в 3D план и да превърне плана в реалистични снимки. Както всеки инструмент, дава по-добри резултати, когато получи по-добри данни. Тези навици правят видима разлика." },
      { type: "h2", text: "Как да снимате за качване" },
      { type: "ul", items: [
        "Застанете в ъгъл и снимайте към срещуположния ъгъл, така че да се виждат две стени и подът.",
        "Дръжте телефона на височина на гърдите и го дръжте изправен, без да го накланяте нагоре или надолу.",
        "Включете осветлението и отворете пердетата. Равномерната светла светлина показва ръбове и цветове.",
        "Разчистете пода. Колкото по-малко разхвърляни предмети, толкова по-ясна е формата на стаята.",
        "Използвайте обикновена снимка, а не панорама или изключително широкоъгълен обектив.",
      ] },
      { type: "h2", text: "Проверете плана, преди да генерирате снимки" },
      { type: "p", text: "След като приложението прочете снимката ви, погледнете плана. Преместете врата, прозорец или мебел, които са на грешно място, и коригирайте размера на стаята. Всичко, което генерирате после, следва този план, така че една минута тук спестява много повторни опити." },
      { type: "h2", text: "Как да насочвате генерираните снимки" },
      { type: "ul", items: [
        "Изберете гледките, които наистина ви трябват, като гледката от вратата, вместо всички ъгли.",
        "Първо изберете стил и палитра, после прецизирайте. Големите промени се оценяват по-лесно от много дребни.",
        "Променяйте по едно нещо: първо пода, после цвета на стените, после мебел. Ще видите какво е направила всяка промяна.",
        "Описвайте промените с прости думи, например „по-топъл дървен под“ или „по-тъмнозелен диван“.",
      ] },
      { type: "tip", text: "Ако резултатът изглежда грешен, погледнете първо плана. Грешно измерена стена или липсващ прозорец в плана се проявява като странна снимка." },
      { type: "h2", text: "Запазете добрите" },
      { type: "p", text: "Изберете снимката, която харесвате най-много, за основна снимка на стаята и запазете останалите за сравнение. Добавете стаята към дизайн, за да я намерите по-късно, и я споделете в [галерията](/library), ако искате да я покажете. Когато сте готови за нова стая, отворете [конструктора на стаи](/build) или качете друга снимка." },
    ],
  },
}
