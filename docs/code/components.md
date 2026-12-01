# Componentes

> Última actualización: 01/12/2026

# Componentes de negocio

Ubicación principal: `app/components` y componentes cercanos a sus módulos.

## CountdownTimer

Componente reutilizable para representar plazos operativos.

Responsabilidades:

- Recibir `startDate`, duración en horas, título y mensajes.
- Calcular el tiempo restante en el cliente.
- Mostrar días sólo cuando son mayores a cero.
- Mostrar horas y minutos; no muestra segundos.
- Mantener estilo azul consistente con Dropit.
- Mostrar mensaje informativo al vencer.

No ejecuta cancelaciones ni cambios de estado. El backend sigue siendo la autoridad.

## HorariosEstablecimiento

Componente para configurar horarios semanales estructurados.

Responsabilidades:

- configurar horarios por día;
- permitir múltiples intervalos en un mismo día;
- representar días cerrados;
- reutilizar configuraciones entre días cuando la UX lo permita;
- entregar una estructura que pueda persistirse en `establecimiento_horarios`.

Los horarios son informativos y no representan disponibilidad en tiempo real.

## Otros componentes

- Navbar
- MobileBottomNav
- MapaEstablecimientos
- StarsPromedio
- RoleSwitcher
- SelectorHorario

# Componentes UI

Ubicación: `components/ui`.

Implementan presentación y no deben contener reglas críticas del negocio.


## FlowGuideModal

Modal reutilizable para hitos y siguientes pasos. Se utiliza cuando una acción importante terminó correctamente y Dropit necesita comunicar qué ocurrió y qué debe hacer el usuario después. Admite título y subtítulo, dato principal, pasos siguientes, recomendación, feedback y múltiples acciones. La lógica específica del negocio debe permanecer fuera del componente.

## OnboardingModal

Modal reutilizable para experiencias educativas por pasos. Admite paso actual y total, contenido específico por paso, regresar, avanzar, omitir y finalizar. Su presentación funciona como bottom sheet en móvil y modal centrado en escritorio. La persistencia del onboarding no pertenece al componente; la pantalla que lo utiliza decide cómo consultar y guardar el estado.

### Extensión para compra de Coins (noviembre 2026)

`FlowGuideModal` permite omitir `heroValue` para hitos sin folio o dato principal; en ese caso no se renderiza la tarjeta del dato y el encabezado ocupa una sola columna. `SharePedidoCard` continúa proporcionando el folio y conserva su presentación. El modal de compra de Coins reutiliza el mismo componente con tres pasos y una acción.

## Navegación compartida — Mobile V1 (noviembre 2026)

- `app/components/Navbar.jsx`: encabezado móvil compacto.
- `app/components/ClientLayout.jsx`: ajuste de distribución y márgenes móviles.
- `app/components/mobile/MobileBottomNav.tsx`: barra inferior integrada, fondo blanco, borde superior, ancho completo y padding `env(safe-area-inset-bottom)`; altura mínima de elemento 52 px y texto 11 px.
- Los cambios son compartidos por vendedor y establecimiento; la adaptación visual del segundo se completó en Mobile V2. Falta validar el espacio inferior en PWA instalada.
- `MapaEstablecimientos` admite agrupación opcional; ver [maps.md](maps.md). `StarsPromedio` se conserva; revisar su patrón de consultas en la fase de escalabilidad.

## Componentes compartidos — Mobile V2/V3 (01/12/2026)

- Navbar: menú móvil desplazable con accesos de administración de cuenta y finanzas del establecimiento; MobileBottomNav sin cambios en este bloque. Revisar RoleSwitcher móvil y área segura en PWA instalada.
- `components/ui/FlowGuideModal.tsx`: altura máxima móvil 88dvh, scroll interno, encabezado compacto, pasos horizontales en móvil, acciones de ancho completo y controles táctiles. Se elimina animación de pulso; props y callbacks conservados. Una acción ocupa ancho completo también en escritorio.
- `app/components/CountdownTimer.tsx`: encabezado y cajas de tiempo compactas, cuadrícula de dos o tres columnas; cálculo, intervalo y vencimiento intactos.
- `app/components/billing/FiscalProfileCard.jsx` y `FiscalProfileForm.jsx`: tarjetas, campos y selectores responsive; se mantienen validaciones y contratos fiscales.
- `app/components/auth/LoginCard.tsx`: versión híbrida aprobada, fondo y panel promocional conservados, bordes de 28 px móvil, subtítulo 16 px, selector 14 px y controles táctiles. Google se recibe mediante extraButtons sin modificación de OAuth.
- Regresión de consumidores compartidos y escritorio pendiente.
