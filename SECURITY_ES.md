# Politica de Seguridad

**[Read in English](./SECURITY.md)**

## Versiones Soportadas

| Version | Soportada          |
|---------|--------------------|
| 2.0.x   | :white_check_mark: |
| < 2.0   | :x:                |

## Reportar una Vulnerabilidad

Nos tomamos la seguridad de Bloc de Notas 2 muy en serio. Si has descubierto una vulnerabilidad de seguridad, agradecemos tu ayuda para divulgarla de manera responsable.

### Como Reportar

**Por favor NO reportes vulnerabilidades de seguridad a traves de issues publicos de GitHub.**

En su lugar, envia un correo a: **support@blocnotas2.com**

Incluye lo siguiente en tu reporte:

1. **Descripcion** de la vulnerabilidad
2. **Pasos para reproducir** el problema
3. **Evaluacion de impacto** - que podria lograr un atacante?
4. **Versiones afectadas** de la aplicacion
5. **Solucion sugerida** (si tienes una)

### Que Esperar

- **Confirmacion**: Confirmaremos tu reporte dentro de **48 horas**
- **Evaluacion**: Evaluaremos la vulnerabilidad dentro de **5 dias habiles**
- **Resolucion**: Buscamos corregir vulnerabilidades criticas dentro de **14 dias**
- **Divulgacion**: Coordinaremos contigo el momento de la divulgacion publica

### Alcance

Lo siguiente esta dentro del alcance para reportes de seguridad:

- Aplicacion de escritorio Bloc de Notas 2 (Electron)
- Aplicacion web/PWA de Bloc de Notas 2
- Infraestructura oficial de build y distribucion
- Datos almacenados localmente en la maquina del usuario

### Fuera de Alcance

- Vulnerabilidades en dependencias de terceros (reporta estas a los proyectos respectivos)
- Problemas que requieren acceso fisico a la maquina del usuario
- Ataques de ingenieria social
- Ataques de denegacion de servicio

### Puerto Seguro

Consideramos la investigacion de seguridad realizada de acuerdo con esta politica como:

- Autorizada y no sujeta a accion legal
- util para el proyecto y la comunidad
- Digna de reconocimiento en nuestros agradecimientos de seguridad

### Reconocimiento

Mantenemos una lista de investigadores de seguridad que han divulgado vulnerabilidades de manera responsable. Con tu permiso, agregaremos tu nombre a nuestros agradecimientos de seguridad.

## Mejores Practicas de Seguridad para Usuarios

1. **Manten la app actualizada** a la ultima version
2. **Respalda tus datos** regularmente usando la funcion de backup integrada
3. **Se cauteloso** con archivos importados de fuentes no confiables
4. **Revisa los remotos de Git** antes de hacer push de datos sensibles

## Arquitectura de Seguridad

Bloc de Notas 2 implementa las siguientes medidas de seguridad:

- **Aislamiento de Contexto**: El aislamiento de contexto de Electron esta habilitado
- **Node Integration Deshabilitado**: `nodeIntegration: false` en el renderer
- **Seguridad de Contenido**: El contenido HTML se sanitiza con DOMPurify
- **Local-First**: Los datos se almacenan localmente por defecto, minimizando la exposicion en la nube
- **Sin Telemetria**: No se envian datos a servidores externos sin consentimiento del usuario

---

<div align="center">

[Back to README / Volver al README](./README.md)

</div>
