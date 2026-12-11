import type { UiLanguage } from "@/api/seoulitApiTypes";

/**
 * 개인정보처리방침 문구. 법률 검토를 거치지 않은 초안 (#97)
 * 보존 90일: backend application.yml 의 seoulit.retention.analysis-retention-days 와 함께 바꿔야 함
 */
export interface PrivacyMessages {
  title: string;
  draftNotice: string;
  sections: Array<{ heading: string; lines: string[] }>;
}

const privacyMessagesByLanguage: Record<UiLanguage, PrivacyMessages> = {
  ko: {
    title: "개인정보처리방침",
    draftNotice: "법률 검토를 거치지 않은 초안입니다.",
    sections: [
      {
        heading: "수집 항목",
        lines: [
          "국적, 연령대, 성별, 관심사, 여행 조건 (모두 선택 사항)",
          "보낸 시각",
          "이름, 연락처, 기기 식별자, IP 주소는 이 기록에 저장하지 않습니다.",
          "반복 요청을 막기 위해 IP 주소를 해시로 바꿔 서버 메모리에 최대 10분 보관하며, 위 기록과 연결하지 않습니다.",
        ],
      },
      {
        heading: "수집 목적",
        lines: [
          "국적·연령대 등에 따라 어떤 정보를 많이 찾는지 집계해 관광 안내를 개선합니다.",
          "관리자 화면에는 항목별 건수만 보이며, 5건 미만인 값은 표시하지 않습니다.",
        ],
      },
      {
        heading: "보유 기간",
        lines: ["보낸 날부터 90일. 지난 기록은 하루 한 번 자동으로 삭제합니다."],
      },
      {
        heading: "동의를 거부할 권리",
        lines: [
          "동의하지 않아도 되며, 모든 기능을 그대로 이용할 수 있습니다.",
          "동의하지 않으면 입력한 정보는 이 브라우저에만 저장되고 서버로 보내지 않습니다.",
          "서버 기록은 누구의 것인지 알 수 없어 개별 삭제가 어렵고, 보유 기간이 지나면 삭제됩니다.",
          "브라우저에 저장한 정보는 브라우저의 사이트 데이터 삭제로 지울 수 있습니다.",
        ],
      },
      {
        heading: "하트로 저장한 장소",
        lines: [
          "하트를 누르면 장소 이름, 분류, 누른 시각, 보고 있던 분석 결과, 화면 언어를 서버에 저장합니다.",
          "같은 하트를 두 번 세지 않으려고 브라우저가 만든 무작위 값을 해시로 바꿔 함께 저장합니다. 이름, 연락처, IP 주소, 위에서 입력한 정보는 연결하지 않습니다.",
          "어떤 장소가 많이 저장되는지 집계해 관광 안내를 개선하는 데 씁니다.",
          "하트를 해제하면 서버 기록도 삭제하고, 남은 기록은 누른 날부터 90일 뒤 삭제합니다.",
        ],
      },
      { heading: "문의처", lines: ["팀 확정 필요"] },
    ],
  },
  en: {
    title: "Privacy policy",
    draftNotice: "This is a draft that has not been reviewed by a lawyer.",
    sections: [
      {
        heading: "What we collect",
        lines: [
          "Nationality, age group, gender, interests and travel needs (all optional)",
          "The time it was sent",
          "This record holds no name, contact details, device identifier or IP address.",
          "To stop repeated requests, a hash of your IP address stays in server memory for up to 10 minutes. It is not linked to the record.",
        ],
      },
      {
        heading: "Why we collect it",
        lines: [
          "To count which information people look for by nationality, age group and so on, and improve travel guidance.",
          "The admin screen shows counts only, and hides any value with fewer than 5 records.",
        ],
      },
      {
        heading: "How long we keep it",
        lines: ["90 days from the day it was sent. Older records are deleted automatically once a day."],
      },
      {
        heading: "Your right to refuse",
        lines: [
          "You do not have to agree. Every feature works the same.",
          "If you do not agree, your answers stay in this browser and are not sent to the server.",
          "Records on the server cannot be traced to you, so we cannot delete one on request. They are deleted when the period ends.",
          "You can remove what is saved in your browser by clearing this site's data.",
        ],
      },
      {
        heading: "Places you save with the heart",
        lines: [
          "When you tap a heart, we store the place name, its category, the time, the result you were viewing and the screen language.",
          "So that one heart is not counted twice, we also store a hash of a random value made by your browser. It is not linked to your name, contact details, IP address or the answers above.",
          "We use it to see which places people save and improve travel guidance.",
          "Removing the heart deletes the record. Other records are deleted 90 days after you tapped.",
        ],
      },
      { heading: "Contact", lines: ["To be decided by the team"] },
    ],
  },
  ja: {
    title: "プライバシーポリシー",
    draftNotice: "法的なレビューを受けていない草案です。",
    sections: [
      {
        heading: "収集する項目",
        lines: [
          "国籍、年代、性別、興味、旅行の条件（すべて任意）",
          "送信した日時",
          "この記録には、氏名、連絡先、端末識別子、IPアドレスは保存しません。",
          "繰り返しのリクエストを防ぐため、IPアドレスをハッシュに変換してサーバーのメモリに最大10分間保管します。上記の記録とは紐づけません。",
        ],
      },
      {
        heading: "収集の目的",
        lines: [
          "国籍・年代などによって、どんな情報がよく求められているかを集計し、観光案内の改善に役立てます。",
          "管理画面には項目ごとの件数のみを表示し、5件未満の値は表示しません。",
        ],
      },
      { heading: "保存期間", lines: ["送信した日から90日間。期間を過ぎた記録は1日1回自動的に削除します。"] },
      {
        heading: "同意を拒否する権利",
        lines: [
          "同意しなくても構いません。すべての機能をそのままご利用いただけます。",
          "同意しない場合、入力した情報はこのブラウザにのみ保存され、サーバーには送信されません。",
          "サーバーの記録は誰のものか分からないため個別の削除が難しく、保存期間が過ぎると削除されます。",
          "ブラウザに保存した情報は、ブラウザのサイトデータを削除することで消去できます。",
        ],
      },
      {
        heading: "ハートで保存した場所",
        lines: [
          "ハートをタップすると、場所の名前、分類、タップした日時、表示していた分析結果、画面の言語をサーバーに保存します。",
          "同じハートを二重に数えないよう、ブラウザが作成したランダムな値をハッシュに変換して一緒に保存します。氏名、連絡先、IPアドレス、上記で入力した情報とは紐づけません。",
          "どの場所がよく保存されているかを集計し、観光案内の改善に役立てます。",
          "ハートを外すとサーバーの記録も削除し、残った記録はタップした日から90日後に削除します。",
        ],
      },
      { heading: "お問い合わせ", lines: ["チームで確定する必要があります"] },
    ],
  },
  "zh-CN": {
    title: "隐私政策",
    draftNotice: "这是一份未经法律审核的草案。",
    sections: [
      {
        heading: "收集的信息",
        lines: [
          "国籍、年龄段、性别、兴趣、出行需求（均为选填）",
          "发送时间",
          "此记录不保存姓名、联系方式、设备标识符和 IP 地址。",
          "为防止重复请求，会将 IP 地址转换为哈希值，在服务器内存中最多保留 10 分钟，且不与上述记录关联。",
        ],
      },
      {
        heading: "收集目的",
        lines: [
          "按国籍、年龄段等统计大家常查找哪些信息，以改进旅游指南。",
          "管理页面只显示各项的数量，不显示少于 5 条的数值。",
        ],
      },
      { heading: "保存期限", lines: ["自发送之日起 90 天。过期记录每天自动删除一次。"] },
      {
        heading: "拒绝同意的权利",
        lines: [
          "你可以不同意，所有功能照常使用。",
          "如果不同意，你填写的信息只保存在此浏览器中，不会发送到服务器。",
          "服务器上的记录无法确定属于谁，因此难以单独删除，保存期限届满后会被删除。",
          "保存在浏览器中的信息，可通过清除浏览器的网站数据来删除。",
        ],
      },
      {
        heading: "用爱心收藏的地点",
        lines: [
          "点按爱心时，会在服务器保存地点名称、分类、点按时间、正在查看的分析结果和界面语言。",
          "为避免同一个爱心被重复计数，会把浏览器生成的随机值转换为哈希值一并保存。不与姓名、联系方式、IP 地址以及上面填写的信息关联。",
          "用于统计哪些地点被收藏得多，以改进旅游指南。",
          "取消爱心时会同时删除服务器上的记录，其余记录在点按之日起 90 天后删除。",
        ],
      },
      { heading: "联系方式", lines: ["需由团队确定"] },
    ],
  },
  "zh-TW": {
    title: "隱私權政策",
    draftNotice: "這是一份未經法律審查的草案。",
    sections: [
      {
        heading: "蒐集的資料",
        lines: [
          "國籍、年齡層、性別、興趣、旅行需求（皆為選填）",
          "傳送時間",
          "此紀錄不會儲存姓名、聯絡方式、裝置識別碼及 IP 位址。",
          "為防止重複請求，會將 IP 位址轉換為雜湊值，在伺服器記憶體中最多保留 10 分鐘，且不與上述紀錄連結。",
        ],
      },
      {
        heading: "蒐集目的",
        lines: [
          "依國籍、年齡層等統計大家常查詢哪些資訊，以改善旅遊導覽。",
          "管理頁面只顯示各項目的數量，不顯示少於 5 筆的數值。",
        ],
      },
      { heading: "保存期限", lines: ["自傳送當日起 90 天。過期的紀錄每天自動刪除一次。"] },
      {
        heading: "拒絕同意的權利",
        lines: [
          "你可以不同意，所有功能照常使用。",
          "若不同意，你填寫的資料只會儲存在此瀏覽器中，不會傳送到伺服器。",
          "伺服器上的紀錄無法得知屬於誰，因此難以個別刪除，保存期限屆滿後會刪除。",
          "儲存在瀏覽器中的資料，可透過清除瀏覽器的網站資料來刪除。",
        ],
      },
      {
        heading: "用愛心收藏的地點",
        lines: [
          "點一下愛心時，會在伺服器儲存地點名稱、分類、點擊時間、正在查看的分析結果與介面語言。",
          "為避免同一個愛心被重複計算，會將瀏覽器產生的隨機值轉換為雜湊值一併儲存。不與姓名、聯絡方式、IP 位址及上方填寫的資料連結。",
          "用於統計哪些地點被收藏得多，以改善旅遊導覽。",
          "取消愛心時會一併刪除伺服器上的紀錄，其餘紀錄會在點擊當日起 90 天後刪除。",
        ],
      },
      { heading: "聯絡方式", lines: ["需由團隊確定"] },
    ],
  },
  es: {
    title: "Política de privacidad",
    draftNotice: "Este es un borrador que no ha sido revisado por un abogado.",
    sections: [
      {
        heading: "Qué recogemos",
        lines: [
          "Nacionalidad, grupo de edad, género, intereses y necesidades de viaje (todo opcional)",
          "La hora de envío",
          "Este registro no contiene nombre, datos de contacto, identificador de dispositivo ni dirección IP.",
          "Para evitar solicitudes repetidas, un hash de tu dirección IP permanece en la memoria del servidor hasta 10 minutos. No se vincula con el registro.",
        ],
      },
      {
        heading: "Por qué lo recogemos",
        lines: [
          "Para contar qué información buscan las personas según nacionalidad, grupo de edad, etc., y mejorar la guía turística.",
          "La pantalla de administración solo muestra recuentos y oculta cualquier valor con menos de 5 registros.",
        ],
      },
      { heading: "Cuánto tiempo lo conservamos", lines: ["90 días desde el día del envío. Los registros más antiguos se eliminan automáticamente una vez al día."] },
      {
        heading: "Tu derecho a negarte",
        lines: [
          "No tienes que aceptar. Todas las funciones funcionan igual.",
          "Si no aceptas, tus respuestas se quedan en este navegador y no se envían al servidor.",
          "Los registros del servidor no se pueden vincular contigo, así que no podemos eliminar uno a petición. Se eliminan al terminar el plazo.",
          "Puedes borrar lo guardado en tu navegador eliminando los datos de este sitio.",
        ],
      },
      {
        heading: "Lugares que guardas con el corazón",
        lines: [
          "Al tocar un corazón, guardamos el nombre del lugar, su categoría, la hora, el resultado que estabas viendo y el idioma de la pantalla.",
          "Para no contar dos veces un mismo corazón, guardamos también un hash de un valor aleatorio creado por tu navegador. No se vincula con tu nombre, datos de contacto, dirección IP ni las respuestas anteriores.",
          "Lo usamos para ver qué lugares guarda la gente y mejorar la guía turística.",
          "Al quitar el corazón se elimina el registro. Los demás registros se eliminan 90 días después de tocar.",
        ],
      },
      { heading: "Contacto", lines: ["Pendiente de decidir por el equipo"] },
    ],
  },
  fr: {
    title: "Politique de confidentialité",
    draftNotice: "Ceci est un brouillon qui n'a pas été relu par un juriste.",
    sections: [
      {
        heading: "Ce que nous collectons",
        lines: [
          "Nationalité, tranche d'âge, genre, centres d'intérêt et besoins de voyage (tout est facultatif)",
          "L'heure d'envoi",
          "Cet enregistrement ne contient ni nom, ni coordonnées, ni identifiant d'appareil, ni adresse IP.",
          "Pour éviter les requêtes répétées, un hachage de votre adresse IP reste dans la mémoire du serveur pendant 10 minutes au maximum. Il n'est pas lié à l'enregistrement.",
        ],
      },
      {
        heading: "Pourquoi nous le collectons",
        lines: [
          "Pour compter quelles informations les gens recherchent selon la nationalité, la tranche d'âge, etc., et améliorer le guide touristique.",
          "L'écran d'administration n'affiche que des totaux et masque toute valeur de moins de 5 enregistrements.",
        ],
      },
      { heading: "Durée de conservation", lines: ["90 jours à compter de l'envoi. Les anciens enregistrements sont supprimés automatiquement une fois par jour."] },
      {
        heading: "Votre droit de refuser",
        lines: [
          "Vous n'êtes pas obligé d'accepter. Toutes les fonctions marchent de la même façon.",
          "Si vous n'acceptez pas, vos réponses restent dans ce navigateur et ne sont pas envoyées au serveur.",
          "Les enregistrements du serveur ne peuvent pas vous être rattachés ; nous ne pouvons donc pas en supprimer un sur demande. Ils sont supprimés à la fin de la période.",
          "Vous pouvez effacer ce qui est enregistré dans votre navigateur en supprimant les données de ce site.",
        ],
      },
      {
        heading: "Lieux enregistrés avec le cœur",
        lines: [
          "Lorsque vous touchez un cœur, nous enregistrons le nom du lieu, sa catégorie, l'heure, le résultat que vous consultiez et la langue de l'écran.",
          "Pour qu'un même cœur ne soit pas compté deux fois, nous enregistrons aussi un hachage d'une valeur aléatoire créée par votre navigateur. Il n'est pas lié à votre nom, vos coordonnées, votre adresse IP ni aux réponses ci-dessus.",
          "Nous l'utilisons pour voir quels lieux sont enregistrés et améliorer le guide touristique.",
          "Retirer le cœur supprime l'enregistrement. Les autres enregistrements sont supprimés 90 jours après votre appui.",
        ],
      },
      { heading: "Contact", lines: ["À définir par l'équipe"] },
    ],
  },
  de: {
    title: "Datenschutzerklärung",
    draftNotice: "Dies ist ein Entwurf, der nicht von einem Juristen geprüft wurde.",
    sections: [
      {
        heading: "Was wir erheben",
        lines: [
          "Nationalität, Altersgruppe, Geschlecht, Interessen und Reisebedürfnisse (alles optional)",
          "Den Zeitpunkt des Sendens",
          "Dieser Datensatz enthält keinen Namen, keine Kontaktdaten, keine Gerätekennung und keine IP-Adresse.",
          "Um wiederholte Anfragen zu verhindern, bleibt ein Hash deiner IP-Adresse bis zu 10 Minuten im Serverspeicher. Er wird nicht mit dem Datensatz verknüpft.",
        ],
      },
      {
        heading: "Warum wir es erheben",
        lines: [
          "Um zu zählen, welche Informationen nach Nationalität, Altersgruppe usw. gesucht werden, und die Reiseführung zu verbessern.",
          "Die Admin-Ansicht zeigt nur Anzahlen und blendet jeden Wert mit weniger als 5 Datensätzen aus.",
        ],
      },
      { heading: "Wie lange wir es speichern", lines: ["90 Tage ab dem Tag des Sendens. Ältere Datensätze werden einmal täglich automatisch gelöscht."] },
      {
        heading: "Dein Recht zur Ablehnung",
        lines: [
          "Du musst nicht zustimmen. Alle Funktionen funktionieren gleich.",
          "Wenn du nicht zustimmst, bleiben deine Angaben in diesem Browser und werden nicht an den Server gesendet.",
          "Datensätze auf dem Server lassen sich dir nicht zuordnen, daher können wir einen einzelnen nicht auf Anfrage löschen. Sie werden nach Ablauf der Frist gelöscht.",
          "Was in deinem Browser gespeichert ist, kannst du durch Löschen der Websitedaten entfernen.",
        ],
      },
      {
        heading: "Mit dem Herz gespeicherte Orte",
        lines: [
          "Wenn du auf ein Herz tippst, speichern wir den Ortsnamen, die Kategorie, den Zeitpunkt, das angesehene Ergebnis und die Anzeigesprache.",
          "Damit ein Herz nicht doppelt gezählt wird, speichern wir zusätzlich einen Hash eines zufälligen Werts, den dein Browser erzeugt. Er wird nicht mit deinem Namen, deinen Kontaktdaten, deiner IP-Adresse oder den obigen Angaben verknüpft.",
          "Wir nutzen ihn, um zu sehen, welche Orte gespeichert werden, und die Reiseführung zu verbessern.",
          "Entfernst du das Herz, wird der Datensatz gelöscht. Übrige Datensätze werden 90 Tage nach dem Tippen gelöscht.",
        ],
      },
      { heading: "Kontakt", lines: ["Vom Team noch festzulegen"] },
    ],
  },
  ru: {
    title: "Политика конфиденциальности",
    draftNotice: "Это черновик, не прошедший юридическую проверку.",
    sections: [
      {
        heading: "Что мы собираем",
        lines: [
          "Гражданство, возрастная группа, пол, интересы и условия поездки (всё необязательно)",
          "Время отправки",
          "В этой записи не хранятся имя, контактные данные, идентификатор устройства и IP-адрес.",
          "Чтобы предотвратить повторные запросы, хеш вашего IP-адреса хранится в памяти сервера не более 10 минут. Он не связывается с записью.",
        ],
      },
      {
        heading: "Зачем мы это собираем",
        lines: [
          "Чтобы подсчитывать, какую информацию ищут по гражданству, возрастной группе и т. д., и улучшать туристические подсказки.",
          "Экран администратора показывает только количество и скрывает значения менее чем из 5 записей.",
        ],
      },
      { heading: "Как долго мы храним", lines: ["90 дней со дня отправки. Старые записи автоматически удаляются раз в сутки."] },
      {
        heading: "Ваше право отказаться",
        lines: [
          "Соглашаться необязательно. Все функции работают одинаково.",
          "Если вы не согласны, ваши ответы остаются в этом браузере и не отправляются на сервер.",
          "Записи на сервере невозможно связать с вами, поэтому удалить отдельную запись по запросу нельзя. Они удаляются по окончании срока.",
          "Сохранённое в браузере можно удалить, очистив данные этого сайта.",
        ],
      },
      {
        heading: "Места, сохранённые сердечком",
        lines: [
          "Когда вы нажимаете на сердечко, мы сохраняем название места, его категорию, время, просматриваемый результат и язык экрана.",
          "Чтобы одно сердечко не учитывалось дважды, мы также сохраняем хеш случайного значения, созданного вашим браузером. Он не связывается с вашим именем, контактами, IP-адресом и ответами выше.",
          "Мы используем это, чтобы видеть, какие места сохраняют, и улучшать туристические подсказки.",
          "При снятии сердечка запись удаляется. Остальные записи удаляются через 90 дней после нажатия.",
        ],
      },
      { heading: "Контакты", lines: ["Должна определить команда"] },
    ],
  },
};

export function getPrivacyMessages(uiLanguage: UiLanguage): PrivacyMessages {
  return privacyMessagesByLanguage[uiLanguage];
}
