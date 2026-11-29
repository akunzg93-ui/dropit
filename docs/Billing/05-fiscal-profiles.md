# Billing - Fiscal Profiles

> Última actualización: 29/11/2026

## Objetivo

Guardar datos fiscales reutilizables a nivel de cuenta.

## Modelo

`fiscal_profiles.user_id` identifica al propietario del perfil. Para la operación de establecimientos, cada usuario debe tener un único perfil fiscal compartido por todos los establecimientos de su cuenta. No se permite un perfil fiscal distinto por establecimiento.

La relación `establecimientos.fiscal_profile_id` debe apuntar al perfil fiscal común del usuario. La asignación duplicada por ubicación no cambia la identidad fiscal del titular.

Este principio es obligatorio para el producto. Los datos QA revisados quedaron alineados con el perfil compartido, pero la restricción global en base de datos/APIs aún debe verificarse e implementarse si falta. No asumir que la interfaz por sí sola garantiza la regla.

Campos principales:

- RFC;
- razón social;
- código postal fiscal;
- régimen fiscal;
- uso CFDI;
- email;
- perfil predeterminado;
- activo.

## Vendedor

El vendedor selecciona un perfil al solicitar factura. `invoice_requests.fiscal_data_snapshot` conserva los datos usados en ese momento.

## Establecimiento

`establecimientos.fiscal_profile_id` apunta al perfil fiscal que el establecimiento utilizará como emisor. El perfil debe pertenecer al mismo `usuario_id` propietario del establecimiento.

Para establecimientos, el perfil es único a nivel de usuario y se comparte entre todos sus establecimientos. La UX no debe ofrecer la selección de perfiles fiscales distintos por ubicación. Los vendedores pueden conservar perfiles múltiples si el flujo de facturación de vendedor lo requiere; esa funcionalidad no altera la regla de establecimientos.

El onboarding fiscal puede asociar el perfil después del alta operativa. Un establecimiento sin perfil fiscal no puede validar un CFDI como emisor.
