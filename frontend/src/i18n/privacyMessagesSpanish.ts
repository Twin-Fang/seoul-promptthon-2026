import type { PrivacyMessages } from "./privacyMessages";

/** 개인정보처리방침 문구: es */
export const privacyMessagesSpanish: PrivacyMessages = {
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
};
