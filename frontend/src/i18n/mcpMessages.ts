import type { UiLanguage } from "@/api/seoulitApiTypes";

// 서울릿 데이터 MCP 서버에서 여행자 화면이 쓰는 도구 (백엔드 VisitSeoulMcpClient 의 도구 이름 그대로)
export type SeoulitDataToolName =
  | "match_place"
  | "get_place"
  | "get_official_info"
  | "search_places"
  | "find_facilities"
  | "get_city_now"
  | "get_transit";

export type McpFlowStepId = "extract" | "match" | "connect";

/** MCP 활용 문구: 홈 흐름 구역, 결과 화면 도구 표시·호출 과정, 외부 에이전트 안내 화면 */
export interface McpMessages {
  // 홈 구역
  homeEyebrow: string;
  homeTitle: string;
  homeLead: string;
  homeSteps: Record<McpFlowStepId, { title: string; description: string }>;
  homeAiOnlyText: string;
  homeNearbyText: string;
  homeGuideLink: string;
  // 결과 화면: 작은 도구 표시, 펼치는 호출 과정
  toolMarkLabel: string;
  trailTitle: string;
  formatTrailToolCount: (toolCount: number) => string;
  serverName: string;
  trailNote: string;
  toolPurposes: Record<SeoulitDataToolName, string>;
  officialInfoLoadedText: string;
  // 외부 에이전트 안내 화면
  guideEyebrow: string;
  guideTitle: string;
  guideLead: string;
  endpointTitle: string;
  endpointHint: string;
  copyAddressLabel: string;
  copyLabel: string;
  copiedLabel: string;
  toolListTitle: string;
  formatToolCount: (toolCount: number) => string;
  inputShapeLabel: string;
  examplesTitle: string;
  listExampleLabel: string;
  callExampleLabel: string;
  curlExampleLabel: string;
  loadingText: string;
  tokenRequiredText: string;
  loadFailedText: string;
  internalToolsTitle: string;
  internalToolsLead: string;
  footerLinkLabel: string;
}

const korean: McpMessages = {
  homeEyebrow: "MCP로 확인해요",
  homeTitle: "영상 하나에서 장소를 찾고, 공식 데이터와 MCP로 대조해요",
  homeLead: "AI가 읽은 이름을 그대로 믿지 않아요. 서울릿 데이터 MCP 서버의 도구로 서울관광재단 공식 데이터와 맞춰 보고, 맞은 곳만 공식 정보와 이어요.",
  homeSteps: {
    extract: { title: "AI 추출", description: "영상 글과 썸네일에서 장소 이름을 뽑아요" },
    match: { title: "MCP 대조", description: "장소마다 도구를 불러 공식 데이터 후보를 찾고 확정해요" },
    connect: { title: "공식 정보 연결", description: "확정한 곳에 주소, 운영시간, 재단 안내를 붙여요" },
  },
  homeAiOnlyText: "도구 없이 AI만",
  homeNearbyText: "결과 화면의 주변 구역도 같은 MCP 서버의 도구에서 와요",
  homeGuideLink: "다른 AI 에이전트에서 서울릿 쓰기",
  toolMarkLabel: "MCP 도구",
  trailTitle: "MCP 확인 과정",
  formatTrailToolCount: (toolCount) => `도구 ${toolCount}개`,
  serverName: "서울릿 데이터 MCP",
  trailNote: "이 장소의 값이 나온 도구를 처리 순서대로 보여 줘요. 저장해 둔 값을 쓴 경우에는 이번에 다시 부르지 않았을 수 있어요.",
  toolPurposes: {
    match_place: "공식 데이터에서 같은 장소를 찾고 확정",
    get_place: "공식 장소 정보 (주소, 운영시간, 가까운 역)",
    get_official_info: "서울관광재단 공식 안내 (소개, 사진, 안내 페이지)",
    search_places: "주변 장소, 맛집, 행사, 프로그램",
    find_facilities: "주변 역, 정류장, 화장실, 관광안내소",
    get_city_now: "지금 혼잡도, 날씨, 대기질",
    get_transit: "지하철·버스 도착, 주차장, 따릉이",
  },
  officialInfoLoadedText: "재단 안내를 불러왔어요",
  guideEyebrow: "MCP 서버",
  guideTitle: "다른 AI 에이전트에서 서울릿 쓰기",
  guideLead: "재단 챗봇이나 다른 AI 에이전트가 서울릿을 MCP 도구로 붙일 수 있어요. 아래 주소에 JSON-RPC 2.0으로 요청해요.",
  endpointTitle: "주소",
  endpointHint: "POST 요청 하나로 도구 목록을 받고 도구를 불러요.",
  copyAddressLabel: "주소 복사",
  copyLabel: "복사",
  copiedLabel: "복사됨",
  toolListTitle: "도구 목록",
  formatToolCount: (toolCount) => `서버가 알려 준 도구 ${toolCount}개`,
  inputShapeLabel: "입력 형태",
  examplesTitle: "복사용 호출 예시",
  listExampleLabel: "도구 목록 받기 (tools/list)",
  callExampleLabel: "도구 부르기 (tools/call)",
  curlExampleLabel: "터미널에서 바로 보내기",
  loadingText: "도구 목록을 불러오는 중이에요",
  tokenRequiredText: "이 서버는 접근 토큰이 필요해요. 서울릿 운영자에게 받은 토큰을 Authorization: Bearer 헤더에 넣어 주세요.",
  loadFailedText: "지금은 도구 목록을 불러오지 못했어요. 주소와 예시는 그대로 쓸 수 있어요.",
  internalToolsTitle: "서울릿이 안에서 부르는 MCP 도구",
  internalToolsLead: "결과 화면의 값은 서울릿 데이터 MCP 서버의 아래 도구에서 와요.",
  footerLinkLabel: "AI 에이전트용 MCP",
};

const english: McpMessages = {
  homeEyebrow: "Checked through MCP",
  homeTitle: "Find places in one video, then check them against official data through MCP",
  homeLead: "We don't take the names the AI reads at face value. Tools on the SEOULIT data MCP server match each one with Seoul Tourism Organization data, and only matches get official details.",
  homeSteps: {
    extract: { title: "AI extraction", description: "Reads place names from the video text and thumbnail" },
    match: { title: "MCP matching", description: "Calls a tool for each place to find and confirm the official entry" },
    connect: { title: "Official details", description: "Adds address, opening hours and foundation info to confirmed places" },
  },
  homeAiOnlyText: "AI only, no tools",
  homeNearbyText: "The nearby sections on the result screen come from tools on the same MCP server",
  homeGuideLink: "Use SEOULIT from another AI agent",
  toolMarkLabel: "MCP tool",
  trailTitle: "MCP check trail",
  formatTrailToolCount: (toolCount) => `${toolCount} ${toolCount === 1 ? "tool" : "tools"}`,
  serverName: "SEOULIT data MCP",
  trailNote: "The tools these values come from, in processing order. If a saved copy was used, the tool may not have been called again this time.",
  toolPurposes: {
    match_place: "Finds and confirms the same place in official data",
    get_place: "Official place details (address, hours, nearby stations)",
    get_official_info: "Seoul Tourism Organization info (intro, photos, official page)",
    search_places: "Nearby spots, food, events and programs",
    find_facilities: "Nearby stations, stops, toilets and tourist information",
    get_city_now: "Current crowd level, weather and air quality",
    get_transit: "Subway and bus arrivals, parking and bike stations",
  },
  officialInfoLoadedText: "Foundation info loaded",
  guideEyebrow: "MCP server",
  guideTitle: "Use SEOULIT from another AI agent",
  guideLead: "The foundation chatbot or any AI agent can add SEOULIT as an MCP tool. Send JSON-RPC 2.0 requests to the address below.",
  endpointTitle: "Address",
  endpointHint: "One POST request lists the tools or calls one.",
  copyAddressLabel: "Copy address",
  copyLabel: "Copy",
  copiedLabel: "Copied",
  toolListTitle: "Tools",
  formatToolCount: (toolCount) => `${toolCount} ${toolCount === 1 ? "tool" : "tools"} reported by the server`,
  inputShapeLabel: "Input shape",
  examplesTitle: "Request examples to copy",
  listExampleLabel: "List tools (tools/list)",
  callExampleLabel: "Call a tool (tools/call)",
  curlExampleLabel: "Send from a terminal",
  loadingText: "Loading the tool list",
  tokenRequiredText: "This server needs an access token. Put the token from the SEOULIT operator in an Authorization: Bearer header.",
  loadFailedText: "We couldn't load the tool list right now. The address and examples still work.",
  internalToolsTitle: "MCP tools SEOULIT calls inside",
  internalToolsLead: "Values on the result screen come from these tools on the SEOULIT data MCP server.",
  footerLinkLabel: "MCP for AI agents",
};

const japanese: McpMessages = {
  homeEyebrow: "MCPで確認",
  homeTitle: "動画ひとつから場所を見つけ、MCPで公式データと照合します",
  homeLead: "AIが読み取った名前をそのまま信じません。SEOULITデータMCPサーバーのツールでソウル観光財団の公式データと照らし合わせ、一致した場所だけを公式情報につなぎます。",
  homeSteps: {
    extract: { title: "AI抽出", description: "動画の文章とサムネイルから場所名を取り出します" },
    match: { title: "MCP照合", description: "場所ごとにツールを呼び、公式データの候補を探して確定します" },
    connect: { title: "公式情報の連携", description: "確定した場所に住所・営業時間・財団の案内を付けます" },
  },
  homeAiOnlyText: "ツールなし、AIのみ",
  homeNearbyText: "結果画面の周辺情報も同じMCPサーバーのツールから届きます",
  homeGuideLink: "ほかのAIエージェントでSEOULITを使う",
  toolMarkLabel: "MCPツール",
  trailTitle: "MCP確認の流れ",
  formatTrailToolCount: (toolCount) => `ツール${toolCount}件`,
  serverName: "SEOULITデータMCP",
  trailNote: "この場所の値の出どころとなったツールを処理順に表示します。保存済みの値を使った場合、今回は呼び出していないことがあります。",
  toolPurposes: {
    match_place: "公式データで同じ場所を探して確定",
    get_place: "公式の場所情報（住所、営業時間、最寄り駅）",
    get_official_info: "ソウル観光財団の公式案内（紹介、写真、案内ページ）",
    search_places: "周辺の観光地、グルメ、イベント、プログラム",
    find_facilities: "周辺の駅、停留所、トイレ、観光案内所",
    get_city_now: "現在の混雑度、天気、大気質",
    get_transit: "地下鉄・バスの到着、駐車場、公共自転車",
  },
  officialInfoLoadedText: "財団の案内を読み込みました",
  guideEyebrow: "MCPサーバー",
  guideTitle: "ほかのAIエージェントでSEOULITを使う",
  guideLead: "財団のチャットボットやほかのAIエージェントが、SEOULITをMCPツールとして追加できます。下のアドレスにJSON-RPC 2.0で送信します。",
  endpointTitle: "アドレス",
  endpointHint: "POSTリクエストひとつでツール一覧の取得とツールの呼び出しができます。",
  copyAddressLabel: "アドレスをコピー",
  copyLabel: "コピー",
  copiedLabel: "コピーしました",
  toolListTitle: "ツール一覧",
  formatToolCount: (toolCount) => `サーバーが返したツール${toolCount}件`,
  inputShapeLabel: "入力の形",
  examplesTitle: "コピー用の呼び出し例",
  listExampleLabel: "ツール一覧を取得 (tools/list)",
  callExampleLabel: "ツールを呼ぶ (tools/call)",
  curlExampleLabel: "ターミナルから送る",
  loadingText: "ツール一覧を読み込んでいます",
  tokenRequiredText: "このサーバーにはアクセストークンが必要です。SEOULIT運営者から受け取ったトークンを Authorization: Bearer ヘッダーに入れてください。",
  loadFailedText: "今はツール一覧を読み込めませんでした。アドレスと例はそのまま使えます。",
  internalToolsTitle: "SEOULITが内部で呼ぶMCPツール",
  internalToolsLead: "結果画面の値は、SEOULITデータMCPサーバーの次のツールから届きます。",
  footerLinkLabel: "AIエージェント向けMCP",
};

const simplifiedChinese: McpMessages = {
  homeEyebrow: "通过 MCP 核实",
  homeTitle: "从一个视频中找到地点，再通过 MCP 与官方数据比对",
  homeLead: "我们不会直接相信 AI 读出的名称。SEOULIT 数据 MCP 服务器的工具会把每个地点与首尔旅游财团官方数据比对，只有匹配的地点才会连接官方信息。",
  homeSteps: {
    extract: { title: "AI 提取", description: "从视频文字和缩略图中提取地点名称" },
    match: { title: "MCP 比对", description: "为每个地点调用工具，查找并确认官方数据中的条目" },
    connect: { title: "连接官方信息", description: "为已确认的地点添加地址、营业时间和财团介绍" },
  },
  homeAiOnlyText: "仅 AI，不用工具",
  homeNearbyText: "结果页面的周边信息也来自同一 MCP 服务器的工具",
  homeGuideLink: "在其他 AI 智能体中使用 SEOULIT",
  toolMarkLabel: "MCP 工具",
  trailTitle: "MCP 核实过程",
  formatTrailToolCount: (toolCount) => `${toolCount} 个工具`,
  serverName: "SEOULIT 数据 MCP",
  trailNote: "按处理顺序显示此地点信息来自的工具。如果使用了已保存的数据，本次可能没有再次调用。",
  toolPurposes: {
    match_place: "在官方数据中查找并确认同一地点",
    get_place: "官方地点信息（地址、营业时间、附近车站）",
    get_official_info: "首尔旅游财团官方介绍（简介、照片、介绍页面）",
    search_places: "周边景点、美食、活动和项目",
    find_facilities: "周边车站、公交站、厕所和旅游咨询处",
    get_city_now: "当前拥挤度、天气和空气质量",
    get_transit: "地铁和公交到站、停车场、公共自行车",
  },
  officialInfoLoadedText: "已加载财团介绍",
  guideEyebrow: "MCP 服务器",
  guideTitle: "在其他 AI 智能体中使用 SEOULIT",
  guideLead: "财团聊天机器人或其他 AI 智能体可以把 SEOULIT 添加为 MCP 工具。请以 JSON-RPC 2.0 向下方地址发送请求。",
  endpointTitle: "地址",
  endpointHint: "一个 POST 请求即可获取工具列表或调用工具。",
  copyAddressLabel: "复制地址",
  copyLabel: "复制",
  copiedLabel: "已复制",
  toolListTitle: "工具列表",
  formatToolCount: (toolCount) => `服务器返回的 ${toolCount} 个工具`,
  inputShapeLabel: "输入格式",
  examplesTitle: "可复制的调用示例",
  listExampleLabel: "获取工具列表 (tools/list)",
  callExampleLabel: "调用工具 (tools/call)",
  curlExampleLabel: "在终端中直接发送",
  loadingText: "正在加载工具列表",
  tokenRequiredText: "此服务器需要访问令牌。请将从 SEOULIT 运营方获得的令牌放入 Authorization: Bearer 请求头。",
  loadFailedText: "暂时无法加载工具列表。地址和示例仍可使用。",
  internalToolsTitle: "SEOULIT 内部调用的 MCP 工具",
  internalToolsLead: "结果页面的数据来自 SEOULIT 数据 MCP 服务器的以下工具。",
  footerLinkLabel: "面向 AI 智能体的 MCP",
};

const traditionalChinese: McpMessages = {
  homeEyebrow: "透過 MCP 核實",
  homeTitle: "從一支影片找到地點，再透過 MCP 與官方資料比對",
  homeLead: "我們不會直接相信 AI 讀出的名稱。SEOULIT 資料 MCP 伺服器的工具會將每個地點與首爾觀光財團官方資料比對，只有相符的地點才會連結官方資訊。",
  homeSteps: {
    extract: { title: "AI 擷取", description: "從影片文字與縮圖中擷取地點名稱" },
    match: { title: "MCP 比對", description: "為每個地點呼叫工具，尋找並確認官方資料中的項目" },
    connect: { title: "連結官方資訊", description: "為已確認的地點加上地址、營業時間與財團介紹" },
  },
  homeAiOnlyText: "僅 AI，不用工具",
  homeNearbyText: "結果畫面的周邊資訊也來自同一 MCP 伺服器的工具",
  homeGuideLink: "在其他 AI 代理中使用 SEOULIT",
  toolMarkLabel: "MCP 工具",
  trailTitle: "MCP 核實過程",
  formatTrailToolCount: (toolCount) => `${toolCount} 個工具`,
  serverName: "SEOULIT 資料 MCP",
  trailNote: "依處理順序顯示此地點資訊來自的工具。如果使用了已儲存的資料，本次可能沒有再次呼叫。",
  toolPurposes: {
    match_place: "在官方資料中尋找並確認同一地點",
    get_place: "官方地點資訊（地址、營業時間、附近車站）",
    get_official_info: "首爾觀光財團官方介紹（簡介、照片、介紹頁面）",
    search_places: "周邊景點、美食、活動與課程",
    find_facilities: "周邊車站、公車站、廁所與旅遊服務中心",
    get_city_now: "目前擁擠度、天氣與空氣品質",
    get_transit: "地鐵與公車到站、停車場、公共自行車",
  },
  officialInfoLoadedText: "已載入財團介紹",
  guideEyebrow: "MCP 伺服器",
  guideTitle: "在其他 AI 代理中使用 SEOULIT",
  guideLead: "財團聊天機器人或其他 AI 代理可以將 SEOULIT 加入為 MCP 工具。請以 JSON-RPC 2.0 向下方地址發送請求。",
  endpointTitle: "地址",
  endpointHint: "一個 POST 請求即可取得工具清單或呼叫工具。",
  copyAddressLabel: "複製地址",
  copyLabel: "複製",
  copiedLabel: "已複製",
  toolListTitle: "工具清單",
  formatToolCount: (toolCount) => `伺服器回傳的 ${toolCount} 個工具`,
  inputShapeLabel: "輸入格式",
  examplesTitle: "可複製的呼叫範例",
  listExampleLabel: "取得工具清單 (tools/list)",
  callExampleLabel: "呼叫工具 (tools/call)",
  curlExampleLabel: "在終端機中直接發送",
  loadingText: "正在載入工具清單",
  tokenRequiredText: "此伺服器需要存取權杖。請將從 SEOULIT 營運方取得的權杖放入 Authorization: Bearer 標頭。",
  loadFailedText: "目前無法載入工具清單。地址與範例仍可使用。",
  internalToolsTitle: "SEOULIT 內部呼叫的 MCP 工具",
  internalToolsLead: "結果畫面的資料來自 SEOULIT 資料 MCP 伺服器的以下工具。",
  footerLinkLabel: "給 AI 代理的 MCP",
};

const spanish: McpMessages = {
  homeEyebrow: "Comprobado con MCP",
  homeTitle: "Encuentra lugares en un solo vídeo y compáralos con datos oficiales mediante MCP",
  homeLead: "No damos por buenos los nombres que lee la IA. Las herramientas del servidor MCP de datos de SEOULIT comparan cada uno con los datos de la Organización de Turismo de Seúl, y solo los que coinciden reciben información oficial.",
  homeSteps: {
    extract: { title: "Extracción con IA", description: "Lee los nombres de lugares del texto y la miniatura del vídeo" },
    match: { title: "Comparación MCP", description: "Llama a una herramienta por lugar para encontrar y confirmar la entrada oficial" },
    connect: { title: "Información oficial", description: "Añade dirección, horario e información de la fundación a los lugares confirmados" },
  },
  homeAiOnlyText: "Solo IA, sin herramientas",
  homeNearbyText: "Las secciones cercanas de la pantalla de resultados vienen de herramientas del mismo servidor MCP",
  homeGuideLink: "Usar SEOULIT desde otro agente de IA",
  toolMarkLabel: "Herramienta MCP",
  trailTitle: "Recorrido de comprobación MCP",
  formatTrailToolCount: (toolCount) => `${toolCount} ${toolCount === 1 ? "herramienta" : "herramientas"}`,
  serverName: "MCP de datos de SEOULIT",
  trailNote: "Las herramientas de las que vienen estos datos, en orden de proceso. Si se usó una copia guardada, puede que esta vez no se haya vuelto a llamar.",
  toolPurposes: {
    match_place: "Busca y confirma el mismo lugar en los datos oficiales",
    get_place: "Datos oficiales del lugar (dirección, horario, estaciones cercanas)",
    get_official_info: "Información de la Organización de Turismo de Seúl (resumen, fotos, página oficial)",
    search_places: "Lugares, comida, eventos y programas cercanos",
    find_facilities: "Estaciones, paradas, aseos e información turística cercanos",
    get_city_now: "Afluencia, tiempo y calidad del aire actuales",
    get_transit: "Llegadas de metro y autobús, aparcamientos y bicicletas",
  },
  officialInfoLoadedText: "Información de la fundación cargada",
  guideEyebrow: "Servidor MCP",
  guideTitle: "Usar SEOULIT desde otro agente de IA",
  guideLead: "El chatbot de la fundación o cualquier agente de IA puede añadir SEOULIT como herramienta MCP. Envía solicitudes JSON-RPC 2.0 a la dirección de abajo.",
  endpointTitle: "Dirección",
  endpointHint: "Una solicitud POST lista las herramientas o llama a una.",
  copyAddressLabel: "Copiar dirección",
  copyLabel: "Copiar",
  copiedLabel: "Copiado",
  toolListTitle: "Herramientas",
  formatToolCount: (toolCount) => `${toolCount} ${toolCount === 1 ? "herramienta indicada" : "herramientas indicadas"} por el servidor`,
  inputShapeLabel: "Forma de entrada",
  examplesTitle: "Ejemplos de solicitud para copiar",
  listExampleLabel: "Listar herramientas (tools/list)",
  callExampleLabel: "Llamar a una herramienta (tools/call)",
  curlExampleLabel: "Enviar desde un terminal",
  loadingText: "Cargando la lista de herramientas",
  tokenRequiredText: "Este servidor necesita un token de acceso. Pon el token del operador de SEOULIT en una cabecera Authorization: Bearer.",
  loadFailedText: "No hemos podido cargar la lista de herramientas. La dirección y los ejemplos siguen sirviendo.",
  internalToolsTitle: "Herramientas MCP que SEOULIT usa por dentro",
  internalToolsLead: "Los datos de la pantalla de resultados vienen de estas herramientas del servidor MCP de datos de SEOULIT.",
  footerLinkLabel: "MCP para agentes de IA",
};

const french: McpMessages = {
  homeEyebrow: "Vérifié via MCP",
  homeTitle: "Trouvez des lieux dans une seule vidéo, puis comparez-les aux données officielles via MCP",
  homeLead: "Nous ne prenons pas pour acquis les noms lus par l'IA. Les outils du serveur MCP de données SEOULIT comparent chacun aux données de l'Office du tourisme de Séoul, et seuls les lieux qui correspondent reçoivent des informations officielles.",
  homeSteps: {
    extract: { title: "Extraction par IA", description: "Lit les noms de lieux dans le texte et la miniature de la vidéo" },
    match: { title: "Comparaison MCP", description: "Appelle un outil par lieu pour trouver et confirmer l'entrée officielle" },
    connect: { title: "Informations officielles", description: "Ajoute adresse, horaires et informations de l'office aux lieux confirmés" },
  },
  homeAiOnlyText: "IA seule, sans outil",
  homeNearbyText: "Les rubriques à proximité de l'écran de résultats viennent d'outils du même serveur MCP",
  homeGuideLink: "Utiliser SEOULIT depuis un autre agent IA",
  toolMarkLabel: "Outil MCP",
  trailTitle: "Parcours de vérification MCP",
  formatTrailToolCount: (toolCount) => `${toolCount} ${toolCount === 1 ? "outil" : "outils"}`,
  serverName: "MCP de données SEOULIT",
  trailNote: "Les outils d'où viennent ces données, dans l'ordre de traitement. Si une copie enregistrée a servi, l'outil n'a peut-être pas été rappelé cette fois.",
  toolPurposes: {
    match_place: "Trouve et confirme le même lieu dans les données officielles",
    get_place: "Données officielles du lieu (adresse, horaires, stations proches)",
    get_official_info: "Informations de l'Office du tourisme de Séoul (présentation, photos, page officielle)",
    search_places: "Lieux, restaurants, événements et programmes à proximité",
    find_facilities: "Stations, arrêts, toilettes et offices de tourisme à proximité",
    get_city_now: "Affluence, météo et qualité de l'air actuelles",
    get_transit: "Arrivées de métro et de bus, parkings et vélos",
  },
  officialInfoLoadedText: "Informations de l'office chargées",
  guideEyebrow: "Serveur MCP",
  guideTitle: "Utiliser SEOULIT depuis un autre agent IA",
  guideLead: "Le chatbot de l'office ou tout agent IA peut ajouter SEOULIT comme outil MCP. Envoyez des requêtes JSON-RPC 2.0 à l'adresse ci-dessous.",
  endpointTitle: "Adresse",
  endpointHint: "Une seule requête POST liste les outils ou en appelle un.",
  copyAddressLabel: "Copier l'adresse",
  copyLabel: "Copier",
  copiedLabel: "Copié",
  toolListTitle: "Outils",
  formatToolCount: (toolCount) => `${toolCount} ${toolCount === 1 ? "outil indiqué" : "outils indiqués"} par le serveur`,
  inputShapeLabel: "Forme de l'entrée",
  examplesTitle: "Exemples de requêtes à copier",
  listExampleLabel: "Lister les outils (tools/list)",
  callExampleLabel: "Appeler un outil (tools/call)",
  curlExampleLabel: "Envoyer depuis un terminal",
  loadingText: "Chargement de la liste des outils",
  tokenRequiredText: "Ce serveur demande un jeton d'accès. Placez le jeton fourni par l'exploitant de SEOULIT dans un en-tête Authorization: Bearer.",
  loadFailedText: "Impossible de charger la liste des outils pour l'instant. L'adresse et les exemples restent utilisables.",
  internalToolsTitle: "Outils MCP appelés par SEOULIT",
  internalToolsLead: "Les données de l'écran de résultats viennent de ces outils du serveur MCP de données SEOULIT.",
  footerLinkLabel: "MCP pour agents IA",
};

const german: McpMessages = {
  homeEyebrow: "Per MCP geprüft",
  homeTitle: "Orte in einem einzigen Video finden und per MCP mit offiziellen Daten abgleichen",
  homeLead: "Wir übernehmen die Namen, die die KI liest, nicht ungeprüft. Werkzeuge des SEOULIT-Daten-MCP-Servers gleichen jeden Ort mit den Daten der Seoul Tourism Organization ab, und nur Treffer erhalten offizielle Angaben.",
  homeSteps: {
    extract: { title: "KI-Erkennung", description: "Liest Ortsnamen aus Videotext und Vorschaubild" },
    match: { title: "MCP-Abgleich", description: "Ruft pro Ort ein Werkzeug auf, um den offiziellen Eintrag zu finden und zu bestätigen" },
    connect: { title: "Offizielle Angaben", description: "Ergänzt bestätigte Orte um Adresse, Öffnungszeiten und Infos der Stiftung" },
  },
  homeAiOnlyText: "Nur KI, ohne Werkzeuge",
  homeNearbyText: "Die Bereiche zur Umgebung auf der Ergebnisseite kommen von Werkzeugen desselben MCP-Servers",
  homeGuideLink: "SEOULIT in einem anderen KI-Agenten nutzen",
  toolMarkLabel: "MCP-Werkzeug",
  trailTitle: "MCP-Prüfweg",
  formatTrailToolCount: (toolCount) => `${toolCount} ${toolCount === 1 ? "Werkzeug" : "Werkzeuge"}`,
  serverName: "SEOULIT-Daten-MCP",
  trailNote: "Die Werkzeuge, aus denen diese Werte stammen, in Verarbeitungsreihenfolge. Wurde eine gespeicherte Kopie genutzt, wurde das Werkzeug diesmal eventuell nicht erneut aufgerufen.",
  toolPurposes: {
    match_place: "Findet und bestätigt denselben Ort in den offiziellen Daten",
    get_place: "Offizielle Ortsangaben (Adresse, Öffnungszeiten, Stationen in der Nähe)",
    get_official_info: "Infos der Seoul Tourism Organization (Beschreibung, Fotos, offizielle Seite)",
    search_places: "Orte, Essen, Veranstaltungen und Programme in der Nähe",
    find_facilities: "Stationen, Haltestellen, Toiletten und Touristeninformationen in der Nähe",
    get_city_now: "Aktuelle Auslastung, Wetter und Luftqualität",
    get_transit: "U-Bahn- und Busankünfte, Parkplätze und Leihräder",
  },
  officialInfoLoadedText: "Infos der Stiftung geladen",
  guideEyebrow: "MCP-Server",
  guideTitle: "SEOULIT in einem anderen KI-Agenten nutzen",
  guideLead: "Der Chatbot der Stiftung oder jeder KI-Agent kann SEOULIT als MCP-Werkzeug einbinden. Senden Sie JSON-RPC-2.0-Anfragen an die Adresse unten.",
  endpointTitle: "Adresse",
  endpointHint: "Eine POST-Anfrage listet die Werkzeuge auf oder ruft eines auf.",
  copyAddressLabel: "Adresse kopieren",
  copyLabel: "Kopieren",
  copiedLabel: "Kopiert",
  toolListTitle: "Werkzeuge",
  formatToolCount: (toolCount) => `${toolCount} ${toolCount === 1 ? "Werkzeug" : "Werkzeuge"} laut Server`,
  inputShapeLabel: "Eingabeform",
  examplesTitle: "Anfragebeispiele zum Kopieren",
  listExampleLabel: "Werkzeuge auflisten (tools/list)",
  callExampleLabel: "Werkzeug aufrufen (tools/call)",
  curlExampleLabel: "Aus einem Terminal senden",
  loadingText: "Werkzeugliste wird geladen",
  tokenRequiredText: "Dieser Server braucht ein Zugangstoken. Setzen Sie das Token vom SEOULIT-Betreiber in einen Authorization: Bearer-Header.",
  loadFailedText: "Die Werkzeugliste konnte gerade nicht geladen werden. Adresse und Beispiele funktionieren trotzdem.",
  internalToolsTitle: "MCP-Werkzeuge, die SEOULIT intern aufruft",
  internalToolsLead: "Die Werte auf der Ergebnisseite kommen von diesen Werkzeugen des SEOULIT-Daten-MCP-Servers.",
  footerLinkLabel: "MCP für KI-Agenten",
};

const russian: McpMessages = {
  homeEyebrow: "Проверено через MCP",
  homeTitle: "Находим места в одном видео и сверяем их с официальными данными через MCP",
  homeLead: "Мы не принимаем на веру названия, которые прочитал ИИ. Инструменты MCP-сервера данных SEOULIT сверяют каждое место с данными Туристической организации Сеула, и официальные сведения получают только совпавшие места.",
  homeSteps: {
    extract: { title: "Извлечение ИИ", description: "Находит названия мест в тексте и обложке видео" },
    match: { title: "Сверка через MCP", description: "Для каждого места вызывает инструмент, чтобы найти и подтвердить официальную запись" },
    connect: { title: "Официальные сведения", description: "Добавляет к подтверждённым местам адрес, часы работы и сведения фонда" },
  },
  homeAiOnlyText: "Только ИИ, без инструментов",
  homeNearbyText: "Разделы о том, что рядом, на экране результатов тоже приходят из инструментов этого MCP-сервера",
  homeGuideLink: "Подключить SEOULIT к другому ИИ-агенту",
  toolMarkLabel: "Инструмент MCP",
  trailTitle: "Ход проверки MCP",
  formatTrailToolCount: (toolCount) => `Инструментов: ${toolCount}`,
  serverName: "MCP данных SEOULIT",
  trailNote: "Инструменты, из которых взяты эти сведения, в порядке обработки. Если использована сохранённая копия, инструмент в этот раз мог не вызываться.",
  toolPurposes: {
    match_place: "Находит и подтверждает то же место в официальных данных",
    get_place: "Официальные сведения о месте (адрес, часы работы, ближайшие станции)",
    get_official_info: "Сведения Туристической организации Сеула (описание, фото, официальная страница)",
    search_places: "Места, еда, события и программы рядом",
    find_facilities: "Станции, остановки, туалеты и туристические центры рядом",
    get_city_now: "Текущая загруженность, погода и качество воздуха",
    get_transit: "Прибытие метро и автобусов, парковки и велопрокат",
  },
  officialInfoLoadedText: "Сведения фонда загружены",
  guideEyebrow: "MCP-сервер",
  guideTitle: "Подключить SEOULIT к другому ИИ-агенту",
  guideLead: "Чат-бот фонда или любой ИИ-агент может подключить SEOULIT как инструмент MCP. Отправляйте запросы JSON-RPC 2.0 на адрес ниже.",
  endpointTitle: "Адрес",
  endpointHint: "Один POST-запрос возвращает список инструментов или вызывает инструмент.",
  copyAddressLabel: "Скопировать адрес",
  copyLabel: "Скопировать",
  copiedLabel: "Скопировано",
  toolListTitle: "Инструменты",
  formatToolCount: (toolCount) => `Инструментов на сервере: ${toolCount}`,
  inputShapeLabel: "Формат ввода",
  examplesTitle: "Примеры запросов для копирования",
  listExampleLabel: "Список инструментов (tools/list)",
  callExampleLabel: "Вызов инструмента (tools/call)",
  curlExampleLabel: "Отправить из терминала",
  loadingText: "Загружаем список инструментов",
  tokenRequiredText: "Этому серверу нужен токен доступа. Передайте токен от оператора SEOULIT в заголовке Authorization: Bearer.",
  loadFailedText: "Сейчас не удалось загрузить список инструментов. Адрес и примеры по-прежнему работают.",
  internalToolsTitle: "Инструменты MCP, которые SEOULIT вызывает внутри",
  internalToolsLead: "Данные на экране результатов приходят из этих инструментов MCP-сервера данных SEOULIT.",
  footerLinkLabel: "MCP для ИИ-агентов",
};

export const mcpMessagesByLanguage: Record<UiLanguage, McpMessages> = {
  ko: korean,
  en: english,
  ja: japanese,
  "zh-CN": simplifiedChinese,
  "zh-TW": traditionalChinese,
  es: spanish,
  fr: french,
  de: german,
  ru: russian,
};

/** 화면 언어 > MCP 문구 */
export function getMcpMessages(uiLanguage: UiLanguage): McpMessages {
  return mcpMessagesByLanguage[uiLanguage];
}
