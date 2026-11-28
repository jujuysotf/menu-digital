# Relevamiento Inicial — Menú Digital "Sabores Jujeños"

Este documento reúne las definiciones necesarias junto al cliente antes de comenzar con el desarrollo de la estructura, el diseño visual y la carga del menú. Cada punto impacta directamente en la arquitectura técnica y en la experiencia de uso (especialmente desde el celular).

---

## 1. Identidad, Marca e Idioma

1. **Nombre comercial y bajada:** ¿El nombre visible será únicamente **"Sabores Jujeños"** o desean agregar una descripción corta debajo (por ejemplo, *"Comida casera y minutas"*, *"Cocina regional y cafetería"*)?
   - **Respuesta:** 

2. **Logo y estilo visual:** Como aún no hay logo definitivo, proponemos una paleta cálida inspirada en la cocina jujeña y el norte argentino (tonos tierra/adobe suaves, carbón cálido, acentos en terracota/pimentón y crema papel) con tipografía clara y amigable, preparada mediante variables de diseño para reemplazar colores y sumar el logo cuando esté listo. ¿Están de acuerdo con esta dirección estética o prefieren otro tono (por ejemplo, más rústico/tradicional o más moderno/bodegón)?
   - **Respuesta:** 

3. **Idioma:** ¿El menú estará únicamente en **español** (argentino) o necesitan una versión adicional (por ejemplo, **inglés** o **portugués**) pensada para turistas?
   - **Respuesta:** 

---

## 2. Actualización del Menú Diario y Mantenimiento

4. **¿Quién y desde dónde actualiza el menú diario?** ¿La persona encargada actualizará platos y precios principalmente desde el **celular** o desde una **PC**?
   - **Respuesta:** 

5. **Método de actualización preferido:** ¿Cuál de estas opciones les resulta más cómoda en el día a día?
   - *Opción A:* Un **panel de administración privado** dentro de la misma web (con contraseña/acceso simple) para editar el menú del día, cambiar precios, ocultar platos sin stock y actualizar la fecha con un clic.
   - *Opción B:* Editar una **planilla de Google Sheets** compartida y que la web lea los datos automáticamente.
   - *Opción C:* Un archivo de configuración simple si cuentan con asistencia técnica.
   - **Respuesta:** 

6. **Dinámica del menú diario:** En el menú diario, ¿cambian solo los precios, o también cambian los platos disponibles cada día? ¿Necesitan mostrar la **fecha del día** de forma automática o poder elegir/editar la fecha y un subtítulo (ej. *"Menú del viernes — Incluye bebida / pan"*)?
   - **Respuesta:** 

7. **Control de stock:** ¿Necesitan un interruptor rápido para marcar un plato como **"Agotado / Sin stock"** o **"No disponible hoy"** sin tener que borrarlo?
   - **Respuesta:** 

---

## 3. Estructura del Menú, Moneda y Productos

8. **Moneda y formato de precios:** ¿Los precios se muestran en **pesos argentinos ($)** sin centavos y con separador de miles (ej. `$ 8.500`)?
   - **Respuesta:** 

9. **Variantes y tamaños por producto:** ¿Hay ítems que requieran más de un precio o presentación? Por ejemplo:
   - *Empanadas:* precio por unidad, media docena y docena (y detalle de sabores: carne cortada a cuchillo, pollo, queso, etc.).
   - *Pizzas / Napolitanas / Milanesas:* tamaño entero vs. mitad, o al plato (con guarnición) vs. en sándwich.
   - *Cafetería:* tamaño único o chico/grande; opciones con leche vegetal o acompañamientos.
   - *Bebidas:* tamaño (ej. 354 ml, 500 ml, 1 L, 1.5 L) y marcas disponibles.
   - **Respuesta:** 

10. **Etiquetas informativas:** ¿Desean indicar características útiles en los platos (por ejemplo: *Vegetariano*, *Sin TACC*, *Para compartir*, *Picante* o *Sugerencia de la casa*)?
    - **Respuesta:** 

11. **Contenido inicial de cada sección:** ¿Podrían compartir un listado base (nombres, breve descripción y precios de referencia) para armar la carga inicial?
    - **Menú diario (ejemplos de platos):** 
    - **Empanadas:** 
    - **Pizzas:** 
    - **Napolitanas:** 
    - **Milanesas:** 
    - **Cafetería (café común, café silvestre, submarino, otras infusiones/acompañamientos):** 
    - **Bebidas (gaseosas por marca, aguas saborizadas, agua mineral con/sin gas, etc.):** 

---

## 4. Modalidad de Uso: Solo Consulta vs. Pedidos

12. **Objetivo principal de la carta:** ¿El sitio será **únicamente de consulta** (para ver en mesa mediante QR o revisar precios desde casa) o quieren permitir que el cliente arme un carrito y **envíe el pedido por WhatsApp**?
    - **Respuesta:** 

13. **Modalidades de servicio (si hay pedidos o aclaración informativa):** ¿Trabajan con **consumo en salón**, **retiro en local (take away)** y/o **envío a domicilio (delivery)**? ¿El precio es el mismo en todas las modalidades o hay recargo por envío/cubierto?
    - **Respuesta:** 

---

## 5. Fotos de Productos

14. **Disponibilidad de fotografías:** ¿Cuentan con fotos reales propias de los platos, pizzas, empanadas o cafetería?
    - **Respuesta:** 

15. **En caso de no tener fotos aún:** ¿Prefieren mostrar **tarjetas limpias sin foto** (más rápidas de escanear en celular, estilo carta clásica) con fotos solo en platos destacados/portada, o usar **imágenes referenciales** mientras toman las fotos definitivas?
    - **Respuesta:** 

---

## 6. Datos del Local, Horarios y Contacto

16. **Ubicación:** ¿Cuál es la dirección exacta del local (calle, altura, barrio/localidad, provincia) y el enlace a Google Maps (si tienen)?
    - **Respuesta:** 

17. **Horarios de atención:** ¿Qué días y en qué franjas horarias atienden? (Por ejemplo, si tienen horario corrido o turno mañana/cafetería y turno mediodía/noche).
    - **Respuesta:** 

18. **Canales de contacto y redes:** ¿Qué número de teléfono/WhatsApp y usuario de Instagram/Facebook deben figurar en el sitio?
    - **Respuesta:** 

19. **Medios de pago:** ¿Quieren informar los medios de pago aceptados (efectivo, transferencia, Mercado Pago, tarjetas) o si hay algún descuento en efectivo?
    - **Respuesta:** 

---

## 7. Uso en Salón, QR y Próximos Pasos

20. **Acceso por código QR:** ¿Van a imprimir códigos QR en las mesas para abrir este menú? (De ser así, priorizaremos carga instantánea, barra de categorías fija cómoda para el pulgar y buscador siempre accesible arriba).
    - **Respuesta:** 

21. **Dominio o enlace:** ¿Ya cuentan con un dominio web (ej. `saboresjujenos.com.ar`) o necesitan sugerencias para publicarlo?
    - **Respuesta:** 
