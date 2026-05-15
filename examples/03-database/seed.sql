DELETE FROM messages;
DELETE FROM conversations;
DELETE FROM knowledge_base;

INSERT INTO knowledge_base (category, title, content)
VALUES ('negocio', 'Información básica', 'Grano y Café es una cafetería y restaurante real en Santiago Centro, Chile. Su sitio lo presenta como café, brunch y postres, un lugar para compartir, conversar y disfrutar.');

INSERT INTO knowledge_base (category, title, content)
VALUES ('ubicacion', 'Ubicación y mapa', 'Grano y Café está en Merced #602, Santiago Centro. Link de Google Maps: https://maps.app.goo.gl/zdrtcryLtH5doZ817.');

INSERT INTO knowledge_base (category, title, content)
VALUES ('contacto', 'Contacto y redes', 'El email de contacto publicado es contacto@granoycafe.cl. El sitio oficial es https://granoycafe.cl/. El Instagram publicado es https://www.instagram.com/granoycafe.cl/.');

INSERT INTO knowledge_base (category, title, content)
VALUES ('ambiente', 'Ambiente', 'El sitio dice que Grano y Café es pet friendly y está ubicado en el corazón patrimonial de Santiago Centro, cerca de lugares emblemáticos de la Región Metropolitana.');

INSERT INTO knowledge_base (category, title, content)
VALUES ('politica', 'Límites de respuesta', 'No inventes horarios actuales, precios, carta completa, opciones veganas, opciones sin gluten, alergias, reservas, delivery ni catering. Si la base de datos no contiene la respuesta, di que no tienes esa información y sugiere revisar el sitio oficial, Instagram o Google Maps.');
