# HydroAgro — Frontend React (Persona C)

Interfaz web en **React + TypeScript + Vite** para el análisis de escurrimiento superficial en terrenos agrícolas, alineada a los contratos de **Persona B** (`Hidrografia/hidrologia/`) y lista para conectarse al backend de **Persona A** (FastAPI).

## Pantallas implementadas

- **Inicio de Sesión (`/login`)**: Acceso con roles del sistema (`Administrador`, `Técnico agrícola`, `Analista hidrológico`, `Productor agrícola`, `Usuario de consulta`).
- **Panel General (`/`)**: KPIs hidrológicos, aviso de datos medidos vs. estimados, gráficas SCS-CN y mapa rápido.
- **Parcelas y Polígonos (`/parcelas`)**: Mapa interactivo Leaflet (Esri World Imagery + OpenTopoMap) con dibujo y edición de polígonos, cálculo automático de superficie y medidas de lados, validación de coordenadas, importación CSV/GeoJSON y carga de DEM `.tif`.
- **Suelo, Cultivo y Lluvia (`/datos-campo`)**: Captura de textura, grupo hidrológico, cobertura (`TABLA_CN`), prácticas agrícolas, historial de cambios, eventos de lluvia e importación CSV.
- **Modelo 3D y Flujo D8 (`/modelo-3d`)**: Superficie 3D interactiva con Plotly (`modelo_3d` de Persona B), superposición de variables hidrológicas, exageración vertical, curvas de nivel, rutas D8, confluencias y exportación PNG.
- **Simulación y Mapas (`/simulacion`)**: Simulación SCS-CN, Método Racional y RUSLE con umbrales configurables, parcelas vecinas, mapas temáticos de las 7 variables de `hidrologia/mapas.py`, desbordamientos y exportación.
- **Comparación de Escenarios (`/comparacion`)**: Comparativa Baja / Media / Alta intensidad y escenarios personalizados con gráficas y exportación CSV.
- **Reportes y Exportar (`/reportes`)**: Vista técnica configurable con exportación PDF (impresión / endpoint Persona A), Excel/CSV y JSON.
- **Usuarios y Roles (`/admin`)**: Gestión de usuarios, permisos y respaldo (visible para `Administrador`).

## Ejecutar en desarrollo

```bash
npm install
npm run dev
```

## Conectar con el Backend (Persona A)

Crea un archivo `.env` basado en `.env.example` definiendo `VITE_API_URL=http://localhost:8000`. Sin esta variable, la aplicación opera en **Modo Demo** utilizando estructuras idénticas a las salidas de `Hidrografia/demo/ejecutar_demo.py`.
