# Escudito · Panel de demostración

Abrir: https://ayuda.ethicalshields.ai/panel-escudito/

Esta es una maqueta pública para revisar el funcionamiento con José Alberto. Todos los tickets, usuarios, empresas, equipos y soluciones son ficticios. No hay acceso a GESPRO ni envío de solicitudes reales. Los cambios duran hasta recargar o reiniciar la prueba; no se guardan en el navegador ni en un servidor. No escribas datos reales de clientes.

## Qué probar

1. En **Tickets y seguimiento**, filtra por categoría, prioridad, empresa o estatus. Abre un ticket para ver usuario, equipo, responsable, respuesta y tiempos.
2. **DEMO-002** se cerró hace 12 horas. Puedes escribir un motivo y reabrirlo. Conserva el historial y retira su solución de la biblioteca de prueba.
3. **DEMO-003** se cerró hace 72 horas. No permite reapertura; ofrece crear un ticket relacionado. El cierre «Listo» tampoco basta para alimentar a Escudito.
4. En un ticket abierto, cambia el equipo, el responsable o la prioridad y guarda la gestión. Para cerrar, registra una respuesta, marca Resuelto, guarda y usa Cerrar caso de prueba.
5. En **Prioridades y SLA**, modifica la matriz. La resolución nunca puede superar 24 horas. Cambiar la prioridad o la matriz no reinicia el reloj de los seguimientos abiertos.
6. En **Soluciones en revisión**, revisa DEMO-002 antes de reabrirlo. Marca las comprobaciones de contenido y privacidad y simula la incorporación. En **Biblioteca de Escudito**, prueba la respuesta y el ofrecimiento de soporte.
7. **Equipo y usuarios** muestra un directorio ficticio. El responsable debe pertenecer al equipo y el solicitante a la empresa del caso. Estos selectores no sustituyen los permisos del sistema real.
8. **Reiniciar prueba** restaura los ejemplos y la matriz.

## Reglas y propuestas

- Categoría: Requerimiento, Consulta o Falla. Prioridad: Urgente, Alta, Media o Baja.
- Regla solicitada: máximo de **24 horas para resolver** y reapertura hasta **48 horas corridas desde el cierre**, incluido el límite exacto.
- La matriz inicial es una propuesta: Urgente 15 min / 4 h; Alta 30 min / 8 h; Media 2 h / 16 h; Baja 4 h / 24 h (primera atención / resolución).
- Se proponen horas corridas, sin pausas. El horario real de soporte y las metas por prioridad están pendientes de acordar.
- Resuelto registra la respuesta. Cerrado inicia el plazo de reapertura. Una reapertura válida inicia otro seguimiento y conserva el ciclo anterior; este tratamiento del SLA también debe acordarse con GESPRO.
- Los plazos se calculan al abrir o actualizar la vista usando el reloj del navegador. Los casos resueltos y cerrados conservan su meta. Un vencimiento no cierra automáticamente el ticket.
- Marcar Resuelto o Cerrado no convierte el contenido en solución confirmada. Las respuestas incompletas, no confirmadas o reabiertas quedan fuera de la biblioteca hasta aclaración. Las casillas de privacidad representan revisión humana, no un detector automático.

## Alcance pendiente

Identificación y permisos reales por empresa; conexión autorizada a GESPRO; creación y sincronización de tickets; validación de fechas, plazos y transiciones en el servidor; registro de auditoría; alertas y depuración automática de soluciones.

## Comprobaciones locales

Sin instalación de dependencias, desde la raíz del repositorio:

~~~text
node panel-escudito/tests/panel.cjs
node panel-escudito/tests/gestion.cjs
~~~

La maqueta usa solo sus cinco archivos HTML, CSS y JavaScript. No carga fuentes, bibliotecas, correos, manuales ni datos privados externos.
