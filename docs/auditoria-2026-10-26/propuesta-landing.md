# Propuesta de mejora del landing de Brotar

Fecha: 2026-10-26. Revision de codigo y de la auditoria local; propuesta, sin redisenar aun el landing.

## Que esta respaldado y que no

- HomePage carga proyectos y resumen desde campaignsApi.home y el catalogo. Las cifras no son numeros fijos inventados en el componente: PrismaCampaignHomeRepository calcula cantidad publicada, suma de current_amount y promedio de avance. Que provengan de la base no acredita que sean dinero real o impacto medido; la pasarela del proyecto es simulada y los datos requieren depuracion antes de produccion.
- El sello Impacto sostenible verificado es texto fijo en homeContent.ts, no un estado de verificacion del impacto. Transparencia total y resultados medibles en cada aporte tampoco se comprueban para cada proyecto en ese componente.
- La seleccion destacada prioriza porcentaje financiado y no filtra vencimiento. En la auditoria se encontraron campanas ya vencidas presentadas como Ultimo dia. Corregir estado y fecha antes de destacar proyectos.
- Las frases del acceso son texto propio atribuido a nombres genericos, no testimonios documentados. Se retiraron de la version movil junto con la animacion; escritorio conserva el comportamiento solicitado.

## Direccion propuesta

Mantener la identidad de Brotar: verde institucional #0e4b34, verde de accion #17913f, lima #8cc63f, fondo #f7faf8 y texto #14201a. Reutilizar la tipografia existente, con titulares claros y texto de lectura corto. El elemento principal debe ser un proyecto concreto, con fotografia pertinente, estado real, meta y plazo; evitar sellos decorativos o cifras sin contexto.

Estructura: cabecera compacta; titulo y explicacion; proyectos abiertos; pasos de uso; criterios reales de revision; preguntas frecuentes y contacto.

Ejemplo de texto editorial, no de dato estadistico: Apoya proyectos de tu comunidad. Subtitulo: Conoce sus objetivos, revisa el presupuesto y sigue los avances publicados por sus creadores. Acciones: Explorar proyectos y Crear un proyecto.

En movil, mostrar pronto la primera tarjeta util en lugar de encadenar hero, estadisticas y tres tarjetas promocionales antes de las campanas. Un solo CTA principal por seccion; enlaces secundarios identificables. No introducir imagenes o testimonios ficticios para llenar espacio.

## Criterios para implementar

1. Retirar el sello general de impacto verificado. Mostrar por separado identidad verificada, campana revisada y resultados publicados solo cuando lo respalde el modelo.
2. Definir que se entiende por recaudado: excluir datos demo, evitar sumar monedas diferentes bajo una unica etiqueta y reconciliar los importes con pagos reales cuando exista integracion. El promedio de avance de metas no es una medida de impacto ambiental/social.
3. Definir estados abierto, cerrado y completado usando fechas y reglas del servidor; ajustar el CTA y los textos. El listado actual incluye todo lo publicado.
4. Reemplazar promesas absolutas por informacion concreta: que revisa Brotar, que aporta cada creador, comisiones y limites. No anunciar servicios de asesoria, comites o redes empresariales sin comprobarlos.
5. Estados de carga, vacio y error con explicacion y reintento. No convertir errores de red en ceros que parezcan metricas reales.
6. Validar en 360px, movil y escritorio, teclado y zoom. Fotografias y textos deben corresponder a cada proyecto, incluidas las categorias de salud y cultura.

## Cambio ya implementado: acceso movil

AuthArtSide muestra el logo existente (hoja y marca Brotar) hasta 860px y desmonta el canvas con sus temporizadores. AuthPages.css elimina el panel de 190px y la altura fija en movil, conservando el formulario completo en el flujo de pagina. Aplica a login, registro y recuperacion por compartir componente. El panel animado y estilos de escritorio se conservan.

Validacion: build frontend correcto; ESLint del componente modificado correcto; login y registro inspeccionados en navegador movil, incluido scroll hasta el final del registro. No se crearon cuentas ni se cambiaron credenciales. No se hizo una validacion visual nueva de escritorio.
