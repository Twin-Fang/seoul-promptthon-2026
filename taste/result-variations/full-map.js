// 지도 (Leaflet + OpenStreetMap). 핀: 지금 보는 장소, 영상의 다른 장소, 근처 추천(종류별 색)
(() => {
  function createMap(container, { onPickPlace, onPickItem }) {
    if (!window.L) {
      container.innerHTML = '<p class="map-fallback">지도를 불러오지 못했어요. 인터넷 연결을 확인해 주세요.</p>';
      return { update() {}, locate() {} };
    }
    const map = window.L.map(container, { scrollWheelZoom: false, zoomControl: false });
    window.L.control.zoom({ position: "topright" }).addTo(map);
    window.L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "© OpenStreetMap contributors" }).addTo(map);
    const layer = window.L.layerGroup().addTo(map);
    let itemMarkers = {};

    const icon = (html, size) => window.L.divIcon({ className: "", html, iconSize: [size, size], iconAnchor: [size / 2, size / 2] });

    function placeMarker(place, isCurrent, order) {
      const size = isCurrent ? 76 : 52;
      const mark = isCurrent ? '<b class="here">여기</b>' : `<b class="order">${order}</b>`;
      return window.L.marker(place.coords, {
        icon: icon(`<div class="pin-place${isCurrent ? " current" : ""}">${window.UI.flower(place, size - 16)}${mark}</div>`, size),
        zIndexOffset: isCurrent ? 1000 : 500,
        title: place.name,
      }).bindTooltip(place.name, { direction: "top", offset: [0, -size / 2] });
    }

    /** current: 지금 보는 장소, items: 근처 항목, courseIds: 코스 선(없으면 빈 배열) */
    function update({ current, items, courseIds }) {
      layer.clearLayers();
      itemMarkers = {};
      const places = window.PLACES.filter((p) => p.coords);
      places.forEach((place, i) => {
        placeMarker(place, place.id === current.id, i + 1).on("click", () => onPickPlace(place.id)).addTo(layer);
      });
      const coords = window.SEOULIT_PUBLIC.coords;
      items.forEach((item) => {
        const marker = window.L.marker(coords[item.id], { icon: icon(`<div class="pin-item k-${item.kind}"></div>`, 22), zIndexOffset: 700, title: item.name })
          .bindTooltip(`${item.name}, ${window.SECTIONS.walkText(item, current)}`, { direction: "top", offset: [0, -12] })
          .on("click", () => onPickItem(item.id))
          .addTo(layer);
        itemMarkers[item.id] = marker;
      });
      if (courseIds.length) {
        window.L.polyline(courseIds.map((id) => coords[id]), { color: "#ff2266", weight: 5, dashArray: "2 12" }).addTo(layer);
      }
      const focus = current.coords && !courseIds.length
        ? [current.coords, ...items.map((item) => coords[item.id])]
        : places.map((p) => p.coords);
      map.fitBounds(focus, { paddingTopLeft: [60, 90], paddingBottomRight: [60, 160], maxZoom: 16, animate: false });
    }

    /** 근처 항목 하나를 가운데에 두고 이름을 띄움 */
    function locate(itemId) {
      const marker = itemMarkers[itemId];
      if (!marker) return;
      Object.values(itemMarkers).forEach((m) => m.getElement()?.firstElementChild?.classList.remove("on"));
      marker.getElement()?.firstElementChild?.classList.add("on");
      map.setView(marker.getLatLng(), 17, { animate: false });
      marker.openTooltip();
    }

    return { update, locate };
  }

  window.createTourMap = createMap;
})();
