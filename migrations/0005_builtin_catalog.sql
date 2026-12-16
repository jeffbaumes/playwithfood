-- The built-in foods and food sprites move into the catalog tables, so the catalog lives in one place (D1).
-- INSERT OR IGNORE keeps any change an admin has already made to a food or sprite.
ALTER TABLE catalog_foods ADD COLUMN sort INTEGER NOT NULL DEFAULT 100000;
-- Every change is also kept here, so an admin can undo the last one. Rows in catalog_foods and catalog_sprites are never deleted
-- (a deleted food is stored as hidden), so the newest updated_at only ever goes up and works as the catalog version.
CREATE TABLE catalog_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kind TEXT NOT NULL,
  key TEXT NOT NULL,
  data TEXT,
  at INTEGER NOT NULL
);
CREATE INDEX catalog_history_key ON catalog_history(kind, key, id);
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('apple', '{"name":"Apple","g":"fruit","serv":"1 medium","kcal":95,"p":0.5,"f":0.3,"c":25,"gs":{"fruit":1},"tf":["sliced","chopped"],"form":"piece","col":"rR","starter":12,"avatar":1}', 1796000000000, 1);
UPDATE catalog_foods SET sort = 1 WHERE id = 'apple';
UPDATE catalog_foods SET data = json_set(data, '$.starter', json('12')) WHERE id = 'apple' AND json_extract(data, '$.starter') IS NULL;
UPDATE catalog_foods SET data = json_set(data, '$.avatar', json('1')) WHERE id = 'apple' AND json_extract(data, '$.avatar') IS NULL;
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('green_apple', '{"name":"Green apple","g":"fruit","serv":"1 medium","kcal":95,"p":0.5,"f":0.3,"c":25,"gs":{"fruit":1},"tf":["sliced","chopped"],"form":"piece","col":"gG","spr":"fruit:gG","avatar":19}', 1796000000000, 2);
UPDATE catalog_foods SET sort = 2 WHERE id = 'green_apple';
UPDATE catalog_foods SET data = json_set(data, '$.avatar', json('19')) WHERE id = 'green_apple' AND json_extract(data, '$.avatar') IS NULL;
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('banana', '{"name":"Banana","g":"fruit","serv":"1 medium","kcal":105,"p":1.3,"f":0.4,"c":27,"gs":{"fruit":1},"tf":["sliced","mashed"],"form":"piece","col":"yY","v":{"sliced":"banana_coins"},"starter":6,"avatar":7}', 1796000000000, 3);
UPDATE catalog_foods SET sort = 3 WHERE id = 'banana';
UPDATE catalog_foods SET data = json_set(data, '$.starter', json('6')) WHERE id = 'banana' AND json_extract(data, '$.starter') IS NULL;
UPDATE catalog_foods SET data = json_set(data, '$.avatar', json('7')) WHERE id = 'banana' AND json_extract(data, '$.avatar') IS NULL;
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('orange', '{"name":"Orange","g":"fruit","serv":"1 medium","kcal":62,"p":1.2,"f":0.2,"c":15,"gs":{"fruit":1},"tf":["sliced"],"form":"piece","col":"oO"}', 1796000000000, 4);
UPDATE catalog_foods SET sort = 4 WHERE id = 'orange';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('clementine', '{"name":"Clementine","g":"fruit","serv":"1 fruit","kcal":35,"p":0.6,"f":0.1,"c":9,"gs":{"fruit":0.5},"tf":[],"form":"piece","col":"oO","spr":"fruit:oO"}', 1796000000000, 5);
UPDATE catalog_foods SET sort = 5 WHERE id = 'clementine';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('peach', '{"name":"Peach","g":"fruit","serv":"1 medium","kcal":60,"p":1.4,"f":0.4,"c":15,"gs":{"fruit":1},"tf":["sliced"],"form":"piece","col":"sO","spr":"fruit:sO","avatar":20}', 1796000000000, 6);
UPDATE catalog_foods SET sort = 6 WHERE id = 'peach';
UPDATE catalog_foods SET data = json_set(data, '$.avatar', json('20')) WHERE id = 'peach' AND json_extract(data, '$.avatar') IS NULL;
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('plum', '{"name":"Plum","g":"fruit","serv":"1 fruit","kcal":30,"p":0.5,"f":0.2,"c":8,"gs":{"fruit":0.5},"tf":[],"form":"piece","col":"mB","spr":"fruit:mB"}', 1796000000000, 7);
UPDATE catalog_foods SET sort = 7 WHERE id = 'plum';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('pear', '{"name":"Pear","g":"fruit","serv":"1 medium","kcal":100,"p":0.6,"f":0.2,"c":27,"gs":{"fruit":1},"tf":["sliced"],"form":"piece","col":"lG","spr":"pear:lG","avatar":8}', 1796000000000, 8);
UPDATE catalog_foods SET sort = 8 WHERE id = 'pear';
UPDATE catalog_foods SET data = json_set(data, '$.avatar', json('8')) WHERE id = 'pear' AND json_extract(data, '$.avatar') IS NULL;
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('mango', '{"name":"Mango","g":"fruit","serv":"1 cup","kcal":99,"p":1.4,"f":0.6,"c":25,"gs":{"fruit":1},"tf":["chopped"],"form":"piece","col":"yo","spr":"pear:yo"}', 1796000000000, 9);
UPDATE catalog_foods SET sort = 9 WHERE id = 'mango';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('grapes', '{"name":"Grapes","g":"fruit","serv":"1 cup","kcal":104,"p":1.1,"f":0.2,"c":27,"gs":{"fruit":1},"tf":[],"form":"piece","col":"mB","spr":"cluster:mB"}', 1796000000000, 10);
UPDATE catalog_foods SET sort = 10 WHERE id = 'grapes';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('green_grapes', '{"name":"Green grapes","g":"fruit","serv":"1 cup","kcal":104,"p":1.1,"f":0.2,"c":27,"gs":{"fruit":1},"tf":[],"form":"piece","col":"lG","spr":"cluster:lG"}', 1796000000000, 11);
UPDATE catalog_foods SET sort = 11 WHERE id = 'green_grapes';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('strawberry', '{"name":"Strawberries","g":"fruit","serv":"1 cup","kcal":50,"p":1,"f":0.5,"c":12,"gs":{"fruit":1},"tf":["sliced"],"form":"piece","col":"rR","avatar":2}', 1796000000000, 12);
UPDATE catalog_foods SET sort = 12 WHERE id = 'strawberry';
UPDATE catalog_foods SET data = json_set(data, '$.avatar', json('2')) WHERE id = 'strawberry' AND json_extract(data, '$.avatar') IS NULL;
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('blueberries', '{"name":"Blueberries","g":"fruit","serv":"1 cup","kcal":85,"p":1.1,"f":0.5,"c":21,"gs":{"fruit":1},"tf":[],"form":"piece","col":"mm","starter":3,"avatar":6}', 1796000000000, 13);
UPDATE catalog_foods SET sort = 13 WHERE id = 'blueberries';
UPDATE catalog_foods SET data = json_set(data, '$.starter', json('3')) WHERE id = 'blueberries' AND json_extract(data, '$.starter') IS NULL;
UPDATE catalog_foods SET data = json_set(data, '$.avatar', json('6')) WHERE id = 'blueberries' AND json_extract(data, '$.avatar') IS NULL;
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('raspberries', '{"name":"Raspberries","g":"fruit","serv":"1 cup","kcal":64,"p":1.5,"f":0.8,"c":15,"gs":{"fruit":1},"tf":[],"form":"piece","col":"rR","spr":"cluster:rR"}', 1796000000000, 14);
UPDATE catalog_foods SET sort = 14 WHERE id = 'raspberries';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('blackberries', '{"name":"Blackberries","g":"fruit","serv":"1 cup","kcal":62,"p":2,"f":0.7,"c":14,"gs":{"fruit":1},"tf":[],"form":"piece","col":"Bm","spr":"cluster:Bm"}', 1796000000000, 15);
UPDATE catalog_foods SET sort = 15 WHERE id = 'blackberries';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('cherries', '{"name":"Cherries","g":"fruit","serv":"1 cup","kcal":87,"p":1.5,"f":0.3,"c":22,"gs":{"fruit":1},"tf":[],"form":"piece","col":"rR","spr":"cherries:rR","avatar":9}', 1796000000000, 16);
UPDATE catalog_foods SET sort = 16 WHERE id = 'cherries';
UPDATE catalog_foods SET data = json_set(data, '$.avatar', json('9')) WHERE id = 'cherries' AND json_extract(data, '$.avatar') IS NULL;
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('watermelon', '{"name":"Watermelon","g":"fruit","serv":"1 wedge","kcal":86,"p":1.7,"f":0.4,"c":22,"gs":{"fruit":1},"tf":["chopped"],"form":"piece","col":"rg","spr":"wedge:rgB","avatar":11}', 1796000000000, 17);
UPDATE catalog_foods SET sort = 17 WHERE id = 'watermelon';
UPDATE catalog_foods SET data = json_set(data, '$.avatar', json('11')) WHERE id = 'watermelon' AND json_extract(data, '$.avatar') IS NULL;
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('cantaloupe', '{"name":"Cantaloupe","g":"fruit","serv":"1 cup","kcal":54,"p":1.3,"f":0.3,"c":13,"gs":{"fruit":1},"tf":["chopped"],"form":"piece","col":"oO","spr":"wedge:ogc"}', 1796000000000, 18);
UPDATE catalog_foods SET sort = 18 WHERE id = 'cantaloupe';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('honeydew', '{"name":"Honeydew","g":"fruit","serv":"1 cup","kcal":64,"p":1,"f":0.2,"c":16,"gs":{"fruit":1},"tf":["chopped"],"form":"piece","col":"lG","spr":"wedge:lgc"}', 1796000000000, 19);
UPDATE catalog_foods SET sort = 19 WHERE id = 'honeydew';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('pineapple', '{"name":"Pineapple","g":"fruit","serv":"1 cup","kcal":82,"p":0.9,"f":0.2,"c":22,"gs":{"fruit":1},"tf":["chopped"],"form":"piece","col":"yY","spr":"pineapple:yYo","avatar":10}', 1796000000000, 20);
UPDATE catalog_foods SET sort = 20 WHERE id = 'pineapple';
UPDATE catalog_foods SET data = json_set(data, '$.avatar', json('10')) WHERE id = 'pineapple' AND json_extract(data, '$.avatar') IS NULL;
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('kiwi', '{"name":"Kiwi","g":"fruit","serv":"1 fruit","kcal":42,"p":0.8,"f":0.4,"c":10,"gs":{"fruit":0.5},"tf":[],"form":"piece","col":"gb","spr":"coin:gbk","avatar":12}', 1796000000000, 21);
UPDATE catalog_foods SET sort = 21 WHERE id = 'kiwi';
UPDATE catalog_foods SET data = json_set(data, '$.avatar', json('12')) WHERE id = 'kiwi' AND json_extract(data, '$.avatar') IS NULL;
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('lemon', '{"name":"Lemon","g":"fruit","serv":"1 wedge","kcal":5,"p":0.1,"f":0,"c":1.5,"gs":{},"tf":[],"form":"piece","col":"yY","spr":"fruit:yY","avatar":18}', 1796000000000, 22);
UPDATE catalog_foods SET sort = 22 WHERE id = 'lemon';
UPDATE catalog_foods SET data = json_set(data, '$.avatar', json('18')) WHERE id = 'lemon' AND json_extract(data, '$.avatar') IS NULL;
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('lime', '{"name":"Lime","g":"fruit","serv":"1 wedge","kcal":5,"p":0.1,"f":0,"c":1.5,"gs":{},"tf":[],"form":"piece","col":"lG","spr":"fruit:lG"}', 1796000000000, 23);
UPDATE catalog_foods SET sort = 23 WHERE id = 'lime';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('raisins', '{"name":"Raisins","g":"fruit","serv":"¼ cup","kcal":120,"p":1.2,"f":0.2,"c":32,"gs":{"fruit":1},"tf":[],"form":"piece","col":"Bb","spr":"seeds:Bb"}', 1796000000000, 24);
UPDATE catalog_foods SET sort = 24 WHERE id = 'raisins';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('dried_cranberries', '{"name":"Dried cranberries","g":"fruit","serv":"¼ cup","kcal":120,"p":0,"f":0.5,"c":33,"gs":{"fruit":1},"tf":[],"form":"piece","col":"Rr","spr":"seeds:Rr"}', 1796000000000, 25);
UPDATE catalog_foods SET sort = 25 WHERE id = 'dried_cranberries';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('grapefruit', '{"name":"Grapefruit","g":"fruit","serv":"½ fruit","kcal":52,"p":1,"f":0.2,"c":13,"gs":{"fruit":1},"tf":["sliced"],"form":"piece","col":"sy","spr":"coin:syw"}', 1796000000000, 26);
UPDATE catalog_foods SET sort = 26 WHERE id = 'grapefruit';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('pomegranate', '{"name":"Pomegranate seeds","g":"fruit","serv":"½ cup","kcal":72,"p":1.5,"f":1,"c":16,"gs":{"fruit":0.5},"tf":[],"form":"piece","col":"Rr","spr":"cluster:Rr"}', 1796000000000, 27);
UPDATE catalog_foods SET sort = 27 WHERE id = 'pomegranate';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('applesauce', '{"name":"Applesauce","g":"fruit","serv":"½ cup","kcal":50,"p":0.2,"f":0.1,"c":14,"gs":{"fruit":1},"tf":[],"form":"bowl","col":"cy","holds":"bowl","fill":["c","y","t"],"smooth":1}', 1796000000000, 28);
UPDATE catalog_foods SET sort = 28 WHERE id = 'applesauce';
UPDATE catalog_foods SET data = json_set(data, '$.smooth', json('1')) WHERE id = 'applesauce' AND json_extract(data, '$.smooth') IS NULL;
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('avocado', '{"name":"Avocado","g":"veg","serv":"½ fruit","kcal":120,"p":1.5,"f":11,"c":6,"gs":{"veg":1},"tf":["sliced","mashed"],"form":"piece","col":"lG","starter":11,"avatar":3}', 1796000000000, 29);
UPDATE catalog_foods SET sort = 29 WHERE id = 'avocado';
UPDATE catalog_foods SET data = json_set(data, '$.starter', json('11')) WHERE id = 'avocado' AND json_extract(data, '$.starter') IS NULL;
UPDATE catalog_foods SET data = json_set(data, '$.avatar', json('3')) WHERE id = 'avocado' AND json_extract(data, '$.avatar') IS NULL;
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('carrot', '{"name":"Carrot","g":"veg","serv":"1 medium","kcal":25,"p":0.6,"f":0.1,"c":6,"gs":{"veg":0.5},"tf":["chopped","roasted","steamed"],"form":"piece","col":"oO","avatar":4}', 1796000000000, 30);
UPDATE catalog_foods SET sort = 30 WHERE id = 'carrot';
UPDATE catalog_foods SET data = json_set(data, '$.avatar', json('4')) WHERE id = 'carrot' AND json_extract(data, '$.avatar') IS NULL;
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('broccoli', '{"name":"Broccoli","g":"veg","serv":"1 cup","kcal":55,"p":3.7,"f":0.6,"c":11,"gs":{"veg":1},"tf":["steamed","roasted","chopped"],"form":"piece","col":"gG","avatar":5}', 1796000000000, 31);
UPDATE catalog_foods SET sort = 31 WHERE id = 'broccoli';
UPDATE catalog_foods SET data = json_set(data, '$.avatar', json('5')) WHERE id = 'broccoli' AND json_extract(data, '$.avatar') IS NULL;
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('cauliflower', '{"name":"Cauliflower","g":"veg","serv":"1 cup","kcal":27,"p":2,"f":0.3,"c":5,"gs":{"veg":1},"tf":["steamed","roasted"],"form":"piece","col":"cW","spr":"cluster:cW"}', 1796000000000, 32);
UPDATE catalog_foods SET sort = 32 WHERE id = 'cauliflower';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('tomato', '{"name":"Tomato","g":"veg","serv":"1 medium","kcal":22,"p":1,"f":0.2,"c":5,"gs":{"veg":0.5},"tf":["sliced","chopped","roasted"],"form":"piece","col":"rR","v":{"sliced":"tomato_slice"}}', 1796000000000, 33);
UPDATE catalog_foods SET sort = 33 WHERE id = 'tomato';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('cherry_tomatoes', '{"name":"Cherry tomatoes","g":"veg","serv":"1 cup","kcal":27,"p":1.3,"f":0.3,"c":6,"gs":{"veg":1},"tf":[],"form":"piece","col":"rR","spr":"cluster:rR"}', 1796000000000, 34);
UPDATE catalog_foods SET sort = 34 WHERE id = 'cherry_tomatoes';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('lettuce', '{"name":"Lettuce","g":"veg","serv":"2 leaves","kcal":5,"p":0.5,"f":0.1,"c":1,"gs":{"veg":0.25},"tf":[],"form":"piece","col":"gl","spr":"leaf:glG"}', 1796000000000, 35);
UPDATE catalog_foods SET sort = 35 WHERE id = 'lettuce';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('spinach', '{"name":"Spinach","g":"veg","serv":"1 cup","kcal":7,"p":0.9,"f":0.1,"c":1,"gs":{"veg":0.5},"tf":["steamed"],"form":"piece","col":"Gg","spr":"leaf:GgG"}', 1796000000000, 36);
UPDATE catalog_foods SET sort = 36 WHERE id = 'spinach';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('kale', '{"name":"Kale","g":"veg","serv":"1 cup","kcal":33,"p":2.9,"f":0.6,"c":6,"gs":{"veg":1},"tf":["roasted"],"form":"piece","col":"Gl","spr":"leaf:GlB"}', 1796000000000, 37);
UPDATE catalog_foods SET sort = 37 WHERE id = 'kale';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('cucumber', '{"name":"Cucumber","g":"veg","serv":"½ cup","kcal":8,"p":0.3,"f":0.1,"c":2,"gs":{"veg":0.5},"tf":[],"form":"piece","col":"lG","spr":"coin:lGc"}', 1796000000000, 38);
UPDATE catalog_foods SET sort = 38 WHERE id = 'cucumber';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('zucchini', '{"name":"Zucchini","g":"veg","serv":"1 cup","kcal":20,"p":1.5,"f":0.4,"c":4,"gs":{"veg":1},"tf":["grilled","roasted"],"form":"piece","col":"cG","spr":"coin:cGl"}', 1796000000000, 39);
UPDATE catalog_foods SET sort = 39 WHERE id = 'zucchini';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('red_pepper', '{"name":"Red pepper","g":"veg","serv":"1 medium","kcal":37,"p":1.2,"f":0.4,"c":7,"gs":{"veg":1},"tf":["chopped","roasted","grilled"],"form":"piece","col":"rR","spr":"pepper:rR"}', 1796000000000, 40);
UPDATE catalog_foods SET sort = 40 WHERE id = 'red_pepper';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('yellow_pepper', '{"name":"Yellow pepper","g":"veg","serv":"1 medium","kcal":50,"p":1.9,"f":0.4,"c":12,"gs":{"veg":1},"tf":["chopped","roasted","grilled"],"form":"piece","col":"yY","spr":"pepper:yY"}', 1796000000000, 41);
UPDATE catalog_foods SET sort = 41 WHERE id = 'yellow_pepper';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('green_pepper', '{"name":"Green pepper","g":"veg","serv":"1 medium","kcal":24,"p":1,"f":0.2,"c":6,"gs":{"veg":1},"tf":["chopped","roasted","grilled"],"form":"piece","col":"gG","spr":"pepper:gG"}', 1796000000000, 42);
UPDATE catalog_foods SET sort = 42 WHERE id = 'green_pepper';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('onion', '{"name":"Onion","g":"veg","serv":"½ cup","kcal":32,"p":0.9,"f":0.1,"c":7.5,"gs":{"veg":0.5},"tf":["chopped","fried","roasted"],"form":"piece","col":"cT","spr":"onion:cT"}', 1796000000000, 43);
UPDATE catalog_foods SET sort = 43 WHERE id = 'onion';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('red_onion', '{"name":"Red onion","g":"veg","serv":"½ cup","kcal":32,"p":0.9,"f":0.1,"c":7.5,"gs":{"veg":0.5},"tf":["chopped","sliced"],"form":"piece","col":"mp","spr":"onion:mp"}', 1796000000000, 44);
UPDATE catalog_foods SET sort = 44 WHERE id = 'red_onion';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('garlic', '{"name":"Garlic","g":"veg","serv":"1 clove","kcal":4,"p":0.2,"f":0,"c":1,"gs":{},"tf":["chopped","roasted"],"form":"piece","col":"wW","spr":"onion:wW"}', 1796000000000, 45);
UPDATE catalog_foods SET sort = 45 WHERE id = 'garlic';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('mushroom', '{"name":"Mushrooms","g":"veg","serv":"1 cup","kcal":15,"p":2.2,"f":0.2,"c":2.3,"gs":{"veg":1},"tf":["sliced","grilled","roasted"],"form":"piece","col":"bT","spr":"mushroom:bcT","avatar":17}', 1796000000000, 46);
UPDATE catalog_foods SET sort = 46 WHERE id = 'mushroom';
UPDATE catalog_foods SET data = json_set(data, '$.avatar', json('17')) WHERE id = 'mushroom' AND json_extract(data, '$.avatar') IS NULL;
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('corn', '{"name":"Corn","g":"veg","serv":"1 ear","kcal":90,"p":3.3,"f":1.4,"c":19,"gs":{"veg":1},"tf":["grilled","boiled"],"form":"piece","col":"yY","spr":"corn:yY","avatar":16}', 1796000000000, 47);
UPDATE catalog_foods SET sort = 47 WHERE id = 'corn';
UPDATE catalog_foods SET data = json_set(data, '$.avatar', json('16')) WHERE id = 'corn' AND json_extract(data, '$.avatar') IS NULL;
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('peas', '{"name":"Peas","g":"veg","serv":"½ cup","kcal":62,"p":4,"f":0.2,"c":11,"gs":{"veg":1},"tf":[],"form":"piece","col":"gG","spr":"cluster:gG","avatar":15}', 1796000000000, 48);
UPDATE catalog_foods SET sort = 48 WHERE id = 'peas';
UPDATE catalog_foods SET data = json_set(data, '$.avatar', json('15')) WHERE id = 'peas' AND json_extract(data, '$.avatar') IS NULL;
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('green_beans', '{"name":"Green beans","g":"veg","serv":"1 cup","kcal":31,"p":1.8,"f":0.2,"c":7,"gs":{"veg":1},"tf":["steamed","roasted"],"form":"piece","col":"gG","spr":"beans:gG"}', 1796000000000, 49);
UPDATE catalog_foods SET sort = 49 WHERE id = 'green_beans';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('asparagus', '{"name":"Asparagus","g":"veg","serv":"6 spears","kcal":20,"p":2.2,"f":0.1,"c":4,"gs":{"veg":0.5},"tf":["grilled","roasted","steamed"],"form":"piece","col":"lG","spr":"stalk:lG"}', 1796000000000, 50);
UPDATE catalog_foods SET sort = 50 WHERE id = 'asparagus';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('celery', '{"name":"Celery","g":"veg","serv":"2 stalks","kcal":12,"p":0.6,"f":0.1,"c":2.4,"gs":{"veg":0.5},"tf":["chopped"],"form":"piece","col":"lg","spr":"celery:lg"}', 1796000000000, 51);
UPDATE catalog_foods SET sort = 51 WHERE id = 'celery';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('eggplant', '{"name":"Eggplant","g":"veg","serv":"1 cup","kcal":20,"p":0.8,"f":0.2,"c":5,"gs":{"veg":1},"tf":["grilled","roasted"],"form":"piece","col":"mB","spr":"pear:mB"}', 1796000000000, 52);
UPDATE catalog_foods SET sort = 52 WHERE id = 'eggplant';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('beets', '{"name":"Beets","g":"veg","serv":"½ cup","kcal":37,"p":1.4,"f":0.1,"c":8,"gs":{"veg":0.5},"tf":["roasted","sliced"],"form":"piece","col":"mR","spr":"onion:mR"}', 1796000000000, 53);
UPDATE catalog_foods SET sort = 53 WHERE id = 'beets';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('edamame', '{"name":"Edamame","g":"veg","serv":"½ cup","kcal":95,"p":9,"f":4,"c":7,"gs":{"veg":0.5,"protein":1},"tf":[],"form":"piece","col":"gl","spr":"cluster:gl"}', 1796000000000, 54);
UPDATE catalog_foods SET sort = 54 WHERE id = 'edamame';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('potato', '{"name":"Potato","g":"veg","serv":"1 medium","kcal":160,"p":4.3,"f":0.2,"c":37,"gs":{"veg":1},"tf":["mashed","fried","roasted","boiled"],"form":"piece","col":"tT","spr":"potato:tTb","v":{"mashed":"potato_mash","fried":"fries"},"hbt":{"":"spud","roasted":"spud","boiled":"spud","mashed":"mash"}}', 1796000000000, 55);
UPDATE catalog_foods SET sort = 55 WHERE id = 'potato';
UPDATE catalog_foods SET data = json_set(data, '$.hbt', json('{"":"spud","roasted":"spud","boiled":"spud","mashed":"mash"}')) WHERE id = 'potato' AND json_extract(data, '$.hbt') IS NULL;
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('sweet_potato', '{"name":"Sweet potato","g":"veg","serv":"1 medium","kcal":112,"p":2,"f":0.1,"c":26,"gs":{"veg":1},"tf":["mashed","roasted","fried"],"form":"piece","col":"oO","spr":"potato:oOs","hbt":{"":"spud","roasted":"spud","mashed":"mash"}}', 1796000000000, 56);
UPDATE catalog_foods SET sort = 56 WHERE id = 'sweet_potato';
UPDATE catalog_foods SET data = json_set(data, '$.hbt', json('{"":"spud","roasted":"spud","mashed":"mash"}')) WHERE id = 'sweet_potato' AND json_extract(data, '$.hbt') IS NULL;
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('french_fries', '{"name":"French fries","g":"veg","serv":"1 medium","kcal":365,"p":4,"f":17,"c":48,"gs":{"veg":1},"tf":[],"form":"piece","col":"yY","spr":"fries"}', 1796000000000, 57);
UPDATE catalog_foods SET sort = 57 WHERE id = 'french_fries';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('hash_browns', '{"name":"Hash browns","g":"veg","serv":"1 patty","kcal":150,"p":1.5,"f":9,"c":15,"gs":{"veg":0.5},"tf":[],"form":"piece","col":"yO","spr":"pat:yO"}', 1796000000000, 58);
UPDATE catalog_foods SET sort = 58 WHERE id = 'hash_browns';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('brussels_sprouts', '{"name":"Brussels sprouts","g":"veg","serv":"1 cup","kcal":56,"p":4,"f":0.8,"c":11,"gs":{"veg":1},"tf":["roasted","steamed","sliced"],"form":"piece","col":"gG","spr":"onion:gG"}', 1796000000000, 59);
UPDATE catalog_foods SET sort = 59 WHERE id = 'brussels_sprouts';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('butternut_squash', '{"name":"Butternut squash","g":"veg","serv":"1 cup","kcal":82,"p":1.8,"f":0.2,"c":22,"gs":{"veg":1},"tf":["roasted","mashed","chopped"],"form":"piece","col":"oO","spr":"pear:oO"}', 1796000000000, 60);
UPDATE catalog_foods SET sort = 60 WHERE id = 'butternut_squash';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('salad', '{"name":"Green salad","g":"veg","serv":"2 cups","kcal":25,"p":1.5,"f":0.3,"c":5,"gs":{"veg":1},"tf":[],"form":"bowl","col":"gG","holds":"bowl","fill":["g","G","l"],"starter":9}', 1796000000000, 61);
UPDATE catalog_foods SET sort = 61 WHERE id = 'salad';
UPDATE catalog_foods SET data = json_set(data, '$.starter', json('9')) WHERE id = 'salad' AND json_extract(data, '$.starter') IS NULL;
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('coleslaw', '{"name":"Coleslaw","g":"veg","serv":"½ cup","kcal":150,"p":1,"f":11,"c":13,"gs":{"veg":0.5},"tf":[],"form":"bowl","col":"cg","holds":"bowl","fill":["c","g","p"]}', 1796000000000, 62);
UPDATE catalog_foods SET sort = 62 WHERE id = 'coleslaw';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('veg_soup', '{"name":"Vegetable soup","g":"veg","serv":"1 bowl","kcal":100,"p":3,"f":2,"c":18,"gs":{"veg":1},"tf":[],"form":"bowl","col":"oO","holds":"bowl","fill":["o","g","O"],"smooth":1}', 1796000000000, 63);
UPDATE catalog_foods SET sort = 63 WHERE id = 'veg_soup';
UPDATE catalog_foods SET data = json_set(data, '$.smooth', json('1')) WHERE id = 'veg_soup' AND json_extract(data, '$.smooth') IS NULL;
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('stir_fry', '{"name":"Stir-fry veggies","g":"veg","serv":"1 cup","kcal":80,"p":3,"f":3,"c":10,"gs":{"veg":1.5},"tf":[],"form":"bowl","col":"go","holds":"bowl","fill":["g","o","r"]}', 1796000000000, 64);
UPDATE catalog_foods SET sort = 64 WHERE id = 'stir_fry';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('bread', '{"name":"White bread","g":"grain","serv":"1 slice","kcal":80,"p":3,"f":1,"c":14,"gs":{"grain":1},"tf":["toasted"],"form":"piece","col":"cT","spr":"bread:cT","holds":"slice","hb":"T","hf":["c","w","c"]}', 1796000000000, 65);
UPDATE catalog_foods SET sort = 65 WHERE id = 'bread';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('wheat_bread', '{"name":"Wheat bread","g":"grain","serv":"1 slice","kcal":80,"p":4,"f":1.1,"c":14,"gs":{"grain":1},"tf":["toasted"],"form":"piece","col":"tB","spr":"bread:tB","holds":"slice","hb":"B","hf":["t","T","b"],"starter":5}', 1796000000000, 66);
UPDATE catalog_foods SET sort = 66 WHERE id = 'wheat_bread';
UPDATE catalog_foods SET data = json_set(data, '$.starter', json('5')) WHERE id = 'wheat_bread' AND json_extract(data, '$.starter') IS NULL;
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('sourdough', '{"name":"Sourdough","g":"grain","serv":"1 slice","kcal":90,"p":3.5,"f":0.6,"c":18,"gs":{"grain":1},"tf":["toasted"],"form":"piece","col":"cb","spr":"bread:cb","holds":"slice","hb":"b","hf":["c","c","t"]}', 1796000000000, 67);
UPDATE catalog_foods SET sort = 67 WHERE id = 'sourdough';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('bun', '{"name":"Bun","g":"grain","serv":"1 bun","kcal":140,"p":5,"f":2,"c":26,"gs":{"grain":2},"tf":[],"form":"piece","col":"TT","spr":"bun_top","holds":"bun"}', 1796000000000, 68);
UPDATE catalog_foods SET sort = 68 WHERE id = 'bun';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('bagel', '{"name":"Bagel","g":"grain","serv":"1 bagel","kcal":270,"p":10,"f":1.5,"c":53,"gs":{"grain":3},"tf":["toasted"],"form":"piece","col":"Tt","holds":"bagel"}', 1796000000000, 69);
UPDATE catalog_foods SET sort = 69 WHERE id = 'bagel';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('english_muffin', '{"name":"English muffin","g":"grain","serv":"1 muffin","kcal":130,"p":5,"f":1,"c":26,"gs":{"grain":2},"tf":["toasted"],"form":"piece","col":"ct","holds":"bun","hf":["c","t","c"]}', 1796000000000, 70);
UPDATE catalog_foods SET sort = 70 WHERE id = 'english_muffin';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('tortilla', '{"name":"Tortilla","g":"grain","serv":"1 large","kcal":210,"p":5.5,"f":5,"c":36,"gs":{"grain":2},"tf":[],"form":"piece","col":"ct","holds":"tortilla"}', 1796000000000, 71);
UPDATE catalog_foods SET sort = 71 WHERE id = 'tortilla';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('taco_shell', '{"name":"Taco shells","g":"grain","serv":"2 shells","kcal":120,"p":2,"f":6,"c":16,"gs":{"grain":1},"tf":[],"form":"piece","col":"yY","holds":"tortilla","hf":["y","Y","c"],"hb":"Y"}', 1796000000000, 72);
UPDATE catalog_foods SET sort = 72 WHERE id = 'taco_shell';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('pita', '{"name":"Pita","g":"grain","serv":"1 pita","kcal":165,"p":5.5,"f":0.7,"c":33,"gs":{"grain":2},"tf":[],"form":"piece","col":"ct","holds":"tortilla","hf":["c","t","c"]}', 1796000000000, 73);
UPDATE catalog_foods SET sort = 73 WHERE id = 'pita';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('naan', '{"name":"Naan","g":"grain","serv":"1 piece","kcal":260,"p":9,"f":5,"c":45,"gs":{"grain":2},"tf":[],"form":"piece","col":"cT","holds":"tortilla","hf":["c","T","c"]}', 1796000000000, 74);
UPDATE catalog_foods SET sort = 74 WHERE id = 'naan';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('pancake', '{"name":"Pancakes","g":"grain","serv":"2 small","kcal":180,"p":5,"f":6,"c":26,"gs":{"grain":1},"tf":[],"form":"piece","col":"tT","holds":"pancake"}', 1796000000000, 75);
UPDATE catalog_foods SET sort = 75 WHERE id = 'pancake';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('waffle', '{"name":"Waffle","g":"grain","serv":"1 waffle","kcal":220,"p":6,"f":11,"c":25,"gs":{"grain":1},"tf":[],"form":"piece","col":"tT","holds":"waffle"}', 1796000000000, 76);
UPDATE catalog_foods SET sort = 76 WHERE id = 'waffle';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('french_toast', '{"name":"French toast","g":"grain","serv":"1 slice","kcal":150,"p":5,"f":7,"c":16,"gs":{"grain":1},"tf":[],"form":"piece","col":"yo","holds":"slice","hb":"O","hf":["y","t","o"]}', 1796000000000, 77);
UPDATE catalog_foods SET sort = 77 WHERE id = 'french_toast';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('rice_cake', '{"name":"Rice cake","g":"grain","serv":"1 cake","kcal":35,"p":0.7,"f":0.3,"c":7,"gs":{"grain":0.5},"tf":[],"form":"piece","col":"cw","holds":"bun","hf":["c","w","t"],"hb":"W"}', 1796000000000, 78);
UPDATE catalog_foods SET sort = 78 WHERE id = 'rice_cake';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('biscuit', '{"name":"Biscuit","g":"grain","serv":"1 biscuit","kcal":190,"p":4,"f":9,"c":24,"gs":{"grain":1},"tf":[],"form":"piece","col":"cT","spr":"bun_top","holds":"bun"}', 1796000000000, 79);
UPDATE catalog_foods SET sort = 79 WHERE id = 'biscuit';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('cornbread', '{"name":"Cornbread","g":"grain","serv":"1 piece","kcal":200,"p":4,"f":6,"c":32,"gs":{"grain":1},"tf":[],"form":"piece","col":"yY","spr":"pat:yY"}', 1796000000000, 80);
UPDATE catalog_foods SET sort = 80 WHERE id = 'cornbread';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('rice', '{"name":"White rice","g":"grain","serv":"1 cup","kcal":205,"p":4.3,"f":0.4,"c":45,"gs":{"grain":2},"tf":[],"form":"bowl","col":"wW","holds":"bowl","fill":["w","W","c"]}', 1796000000000, 81);
UPDATE catalog_foods SET sort = 81 WHERE id = 'rice';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('brown_rice', '{"name":"Brown rice","g":"grain","serv":"1 cup","kcal":215,"p":5,"f":1.8,"c":45,"gs":{"grain":2},"tf":[],"form":"bowl","col":"tT","holds":"bowl","fill":["t","T","c"],"starter":8}', 1796000000000, 82);
UPDATE catalog_foods SET sort = 82 WHERE id = 'brown_rice';
UPDATE catalog_foods SET data = json_set(data, '$.starter', json('8')) WHERE id = 'brown_rice' AND json_extract(data, '$.starter') IS NULL;
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('fried_rice', '{"name":"Fried rice","g":"grain","serv":"1 cup","kcal":240,"p":6,"f":8,"c":36,"gs":{"grain":2,"veg":0.5},"tf":[],"form":"bowl","col":"cy","holds":"bowl","fill":["c","y","g"]}', 1796000000000, 83);
UPDATE catalog_foods SET sort = 83 WHERE id = 'fried_rice';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('mac_cheese', '{"name":"Mac and cheese","g":"grain","serv":"1 cup","kcal":310,"p":12,"f":13,"c":36,"gs":{"grain":1.5,"dairy":1},"tf":[],"form":"bowl","col":"yo","holds":"bowl","fill":["y","o","Y"]}', 1796000000000, 84);
UPDATE catalog_foods SET sort = 84 WHERE id = 'mac_cheese';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('quinoa', '{"name":"Quinoa","g":"grain","serv":"1 cup","kcal":222,"p":8,"f":3.6,"c":39,"gs":{"grain":2},"tf":[],"form":"bowl","col":"ct","holds":"bowl","fill":["c","t","r"]}', 1796000000000, 85);
UPDATE catalog_foods SET sort = 85 WHERE id = 'quinoa';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('couscous', '{"name":"Couscous","g":"grain","serv":"1 cup","kcal":176,"p":6,"f":0.3,"c":36,"gs":{"grain":2},"tf":[],"form":"bowl","col":"yc","holds":"bowl","fill":["y","c","t"]}', 1796000000000, 86);
UPDATE catalog_foods SET sort = 86 WHERE id = 'couscous';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('pasta', '{"name":"Pasta","g":"grain","serv":"1 cup","kcal":220,"p":8,"f":1.3,"c":43,"gs":{"grain":2},"tf":[],"form":"bowl","col":"yY","holds":"bowl","fill":["y","Y","c"]}', 1796000000000, 87);
UPDATE catalog_foods SET sort = 87 WHERE id = 'pasta';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('noodles', '{"name":"Noodles","g":"grain","serv":"1 cup","kcal":220,"p":7,"f":3,"c":40,"gs":{"grain":2},"tf":[],"form":"bowl","col":"yc","holds":"bowl","fill":["y","c","Y"]}', 1796000000000, 88);
UPDATE catalog_foods SET sort = 88 WHERE id = 'noodles';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('ramen', '{"name":"Ramen","g":"grain","serv":"1 bowl","kcal":380,"p":10,"f":14,"c":52,"gs":{"grain":2},"tf":[],"form":"bowl","col":"oy","holds":"bowl","fill":["o","y","g"],"smooth":1}', 1796000000000, 89);
UPDATE catalog_foods SET sort = 89 WHERE id = 'ramen';
UPDATE catalog_foods SET data = json_set(data, '$.smooth', json('1')) WHERE id = 'ramen' AND json_extract(data, '$.smooth') IS NULL;
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('oatmeal', '{"name":"Oatmeal","g":"grain","serv":"1 bowl","kcal":160,"p":6,"f":3,"c":27,"gs":{"grain":1},"tf":[],"form":"bowl","col":"tT","holds":"bowl","fill":["t","T","c"],"starter":2}', 1796000000000, 90);
UPDATE catalog_foods SET sort = 90 WHERE id = 'oatmeal';
UPDATE catalog_foods SET data = json_set(data, '$.starter', json('2')) WHERE id = 'oatmeal' AND json_extract(data, '$.starter') IS NULL;
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('cereal', '{"name":"Cereal","g":"grain","serv":"1 cup","kcal":150,"p":3,"f":2,"c":33,"gs":{"grain":1},"tf":[],"form":"bowl","col":"ot","holds":"bowl","fill":["w","o","t"]}', 1796000000000, 91);
UPDATE catalog_foods SET sort = 91 WHERE id = 'cereal';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('granola', '{"name":"Granola","g":"grain","serv":"¼ cup","kcal":120,"p":3,"f":4,"c":20,"gs":{"grain":1},"tf":[],"form":"piece","col":"Tt"}', 1796000000000, 92);
UPDATE catalog_foods SET sort = 92 WHERE id = 'granola';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('croissant', '{"name":"Croissant","g":"grain","serv":"1 croissant","kcal":230,"p":5,"f":12,"c":26,"gs":{"grain":1},"tf":[],"form":"piece","col":"tT","spr":"croissant:tT"}', 1796000000000, 93);
UPDATE catalog_foods SET sort = 93 WHERE id = 'croissant';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('crackers', '{"name":"Crackers","g":"grain","serv":"6 crackers","kcal":130,"p":2,"f":5,"c":20,"gs":{"grain":1},"tf":[],"form":"piece","col":"tT","spr":"cracker:tT"}', 1796000000000, 94);
UPDATE catalog_foods SET sort = 94 WHERE id = 'crackers';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('pretzels', '{"name":"Pretzels","g":"grain","serv":"1 oz","kcal":110,"p":3,"f":1,"c":23,"gs":{"grain":1},"tf":[],"form":"piece","col":"bB","spr":"pretzel:bB"}', 1796000000000, 95);
UPDATE catalog_foods SET sort = 95 WHERE id = 'pretzels';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('popcorn', '{"name":"Popcorn","g":"grain","serv":"3 cups","kcal":93,"p":3,"f":1,"c":19,"gs":{"grain":1},"tf":[],"form":"piece","col":"cy","spr":"cluster:cy"}', 1796000000000, 96);
UPDATE catalog_foods SET sort = 96 WHERE id = 'popcorn';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('croutons', '{"name":"Croutons","g":"grain","serv":"¼ cup","kcal":30,"p":1,"f":1,"c":5,"gs":{"grain":0.25},"tf":[],"form":"piece","col":"tT","spr":"dice:tT"}', 1796000000000, 97);
UPDATE catalog_foods SET sort = 97 WHERE id = 'croutons';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('pizza', '{"name":"Pizza","g":"grain","serv":"1 slice","kcal":285,"p":12,"f":10,"c":36,"gs":{"grain":1,"dairy":0.5},"tf":[],"form":"piece","col":"yr","holds":"pizza"}', 1796000000000, 98);
UPDATE catalog_foods SET sort = 98 WHERE id = 'pizza';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('hot_dog', '{"name":"Hot dog","g":"grain","serv":"1 in a bun","kcal":290,"p":11,"f":17,"c":23,"gs":{"grain":1,"protein":1},"tf":[],"form":"piece","col":"tr","spr":"hotdog"}', 1796000000000, 99);
UPDATE catalog_foods SET sort = 99 WHERE id = 'hot_dog';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('burrito', '{"name":"Burrito","g":"grain","serv":"1 burrito","kcal":600,"p":25,"f":22,"c":75,"gs":{"grain":2,"protein":2,"veg":0.5},"tf":[],"form":"piece","col":"cT","spr":"burrito:c"}', 1796000000000, 100);
UPDATE catalog_foods SET sort = 100 WHERE id = 'burrito';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('sushi', '{"name":"Sushi roll","g":"grain","serv":"6 pieces","kcal":250,"p":9,"f":7,"c":38,"gs":{"grain":1,"protein":1},"tf":[],"form":"piece","col":"wB","spr":"sushi"}', 1796000000000, 101);
UPDATE catalog_foods SET sort = 101 WHERE id = 'sushi';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('dumplings', '{"name":"Dumplings","g":"grain","serv":"6 dumplings","kcal":260,"p":11,"f":9,"c":33,"gs":{"grain":1,"protein":1},"tf":["steamed","fried"],"form":"piece","col":"wW","spr":"dumplings"}', 1796000000000, 102);
UPDATE catalog_foods SET sort = 102 WHERE id = 'dumplings';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('egg', '{"name":"Egg","g":"protein","serv":"1 large","kcal":72,"p":6,"f":5,"c":0.4,"gs":{"protein":1},"tf":["fried","boiled","scrambled"],"form":"piece","col":"yw","spr":"egg_whole","v":{"fried":"egg_fried","boiled":"egg_boiled","scrambled":"egg_scrambled"},"starter":4,"avatar":13,"hbt":{"fried":"fried","scrambled":"blob"}}', 1796000000000, 103);
UPDATE catalog_foods SET sort = 103 WHERE id = 'egg';
UPDATE catalog_foods SET data = json_set(data, '$.starter', json('4')) WHERE id = 'egg' AND json_extract(data, '$.starter') IS NULL;
UPDATE catalog_foods SET data = json_set(data, '$.avatar', json('13')) WHERE id = 'egg' AND json_extract(data, '$.avatar') IS NULL;
UPDATE catalog_foods SET data = json_set(data, '$.hbt', json('{"fried":"fried","scrambled":"blob"}')) WHERE id = 'egg' AND json_extract(data, '$.hbt') IS NULL;
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('chicken_breast', '{"name":"Chicken breast","g":"protein","serv":"4 oz","kcal":165,"p":31,"f":3.6,"c":0,"gs":{"protein":4},"tf":["grilled","roasted","fried","chopped"],"form":"piece","col":"tT","spr":"fillet:tT","starter":7}', 1796000000000, 104);
UPDATE catalog_foods SET sort = 104 WHERE id = 'chicken_breast';
UPDATE catalog_foods SET data = json_set(data, '$.starter', json('7')) WHERE id = 'chicken_breast' AND json_extract(data, '$.starter') IS NULL;
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('chicken', '{"name":"Chicken drumstick","g":"protein","serv":"1 drumstick","kcal":190,"p":24,"f":10,"c":0,"gs":{"protein":2},"tf":["grilled","fried","roasted"],"form":"piece","col":"tT"}', 1796000000000, 105);
UPDATE catalog_foods SET sort = 105 WHERE id = 'chicken';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('chicken_thigh', '{"name":"Chicken thigh","g":"protein","serv":"1 thigh","kcal":210,"p":26,"f":11,"c":0,"gs":{"protein":3},"tf":["grilled","roasted","fried","chopped"],"form":"piece","col":"oT","spr":"fillet:oT"}', 1796000000000, 106);
UPDATE catalog_foods SET sort = 106 WHERE id = 'chicken_thigh';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('chicken_wings', '{"name":"Chicken wings","g":"protein","serv":"4 wings","kcal":320,"p":27,"f":22,"c":0,"gs":{"protein":3},"tf":["grilled","fried","roasted"],"form":"piece","col":"tT","spr":"wing:tT"}', 1796000000000, 107);
UPDATE catalog_foods SET sort = 107 WHERE id = 'chicken_wings';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('buffalo_wings', '{"name":"Buffalo wings","g":"protein","serv":"4 wings","kcal":380,"p":28,"f":28,"c":1,"gs":{"protein":3},"tf":[],"form":"piece","col":"oR","spr":"wing:oR"}', 1796000000000, 108);
UPDATE catalog_foods SET sort = 108 WHERE id = 'buffalo_wings';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('chicken_nuggets', '{"name":"Chicken nuggets","g":"protein","serv":"6 nuggets","kcal":270,"p":14,"f":17,"c":16,"gs":{"protein":2,"grain":0.5},"tf":[],"form":"piece","col":"yO","spr":"nuggets:yO"}', 1796000000000, 109);
UPDATE catalog_foods SET sort = 109 WHERE id = 'chicken_nuggets';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('chicken_tenders', '{"name":"Chicken tenders","g":"protein","serv":"3 tenders","kcal":330,"p":24,"f":17,"c":19,"gs":{"protein":3,"grain":0.5},"tf":[],"form":"piece","col":"yO","spr":"tenders:yO"}', 1796000000000, 110);
UPDATE catalog_foods SET sort = 110 WHERE id = 'chicken_tenders';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('rotisserie_chicken', '{"name":"Rotisserie chicken","g":"protein","serv":"4 oz","kcal":250,"p":28,"f":15,"c":0,"gs":{"protein":3},"tf":["chopped"],"form":"piece","col":"oO","spr":"roast:oO"}', 1796000000000, 111);
UPDATE catalog_foods SET sort = 111 WHERE id = 'rotisserie_chicken';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('chicken_salad', '{"name":"Chicken salad","g":"protein","serv":"½ cup","kcal":200,"p":14,"f":15,"c":3,"gs":{"protein":2},"tf":[],"form":"bowl","col":"ct","holds":"bowl","fill":["c","t","g"]}', 1796000000000, 112);
UPDATE catalog_foods SET sort = 112 WHERE id = 'chicken_salad';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('chicken_soup', '{"name":"Chicken noodle soup","g":"protein","serv":"1 bowl","kcal":160,"p":9,"f":5,"c":19,"gs":{"protein":1,"grain":0.5,"veg":0.5},"tf":[],"form":"bowl","col":"yc","holds":"bowl","fill":["y","c","o"],"smooth":1}', 1796000000000, 113);
UPDATE catalog_foods SET sort = 113 WHERE id = 'chicken_soup';
UPDATE catalog_foods SET data = json_set(data, '$.smooth', json('1')) WHERE id = 'chicken_soup' AND json_extract(data, '$.smooth') IS NULL;
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('ground_beef', '{"name":"Ground beef","g":"protein","serv":"4 oz","kcal":290,"p":26,"f":20,"c":0,"gs":{"protein":3},"tf":[],"form":"piece","col":"bB","spr":"lumpy:bB"}', 1796000000000, 114);
UPDATE catalog_foods SET sort = 114 WHERE id = 'ground_beef';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('ground_turkey', '{"name":"Ground turkey","g":"protein","serv":"4 oz","kcal":230,"p":27,"f":13,"c":0,"gs":{"protein":3},"tf":[],"form":"piece","col":"tT","spr":"lumpy:tT"}', 1796000000000, 115);
UPDATE catalog_foods SET sort = 115 WHERE id = 'ground_turkey';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('pulled_pork', '{"name":"Pulled pork","g":"protein","serv":"4 oz","kcal":230,"p":23,"f":13,"c":6,"gs":{"protein":3},"tf":[],"form":"piece","col":"bB","spr":"shreds:bB"}', 1796000000000, 116);
UPDATE catalog_foods SET sort = 116 WHERE id = 'pulled_pork';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('protein_bar', '{"name":"Protein bar","g":"protein","serv":"1 bar","kcal":200,"p":20,"f":7,"c":22,"gs":{"protein":1},"tf":[],"form":"piece","col":"tT","spr":"bar:tT"}', 1796000000000, 117);
UPDATE catalog_foods SET sort = 117 WHERE id = 'protein_bar';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('turkey', '{"name":"Turkey slices","g":"protein","serv":"2 slices","kcal":60,"p":10,"f":1,"c":2,"gs":{"protein":1},"tf":["chopped"],"form":"piece","col":"ct","spr":"fillet:ct"}', 1796000000000, 118);
UPDATE catalog_foods SET sort = 118 WHERE id = 'turkey';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('ham', '{"name":"Ham","g":"protein","serv":"2 slices","kcal":60,"p":9,"f":2,"c":1,"gs":{"protein":1},"tf":["chopped"],"form":"piece","col":"pP"}', 1796000000000, 119);
UPDATE catalog_foods SET sort = 119 WHERE id = 'ham';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('bacon', '{"name":"Bacon","g":"protein","serv":"2 slices","kcal":86,"p":6,"f":6.6,"c":0,"gs":{"protein":1},"tf":["chopped"],"form":"piece","col":"rc","spr":"bacon:rc"}', 1796000000000, 120);
UPDATE catalog_foods SET sort = 120 WHERE id = 'bacon';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('sausage', '{"name":"Sausage","g":"protein","serv":"1 link","kcal":180,"p":8,"f":16,"c":1,"gs":{"protein":1},"tf":["sliced","grilled"],"form":"piece","col":"bB","spr":"sausage:bB"}', 1796000000000, 121);
UPDATE catalog_foods SET sort = 121 WHERE id = 'sausage';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('patty', '{"name":"Burger patty","g":"protein","serv":"4 oz","kcal":240,"p":20,"f":17,"c":0,"gs":{"protein":3},"tf":["grilled"],"form":"piece","col":"Bb"}', 1796000000000, 122);
UPDATE catalog_foods SET sort = 122 WHERE id = 'patty';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('meatballs', '{"name":"Meatballs","g":"protein","serv":"3 meatballs","kcal":240,"p":15,"f":17,"c":6,"gs":{"protein":3},"tf":[],"form":"piece","col":"bB","spr":"cluster:bB"}', 1796000000000, 123);
UPDATE catalog_foods SET sort = 123 WHERE id = 'meatballs';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('steak', '{"name":"Steak","g":"protein","serv":"4 oz","kcal":270,"p":26,"f":18,"c":0,"gs":{"protein":3},"tf":["grilled","fried","sliced"],"form":"piece","col":"bB"}', 1796000000000, 124);
UPDATE catalog_foods SET sort = 124 WHERE id = 'steak';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('pork_chop', '{"name":"Pork chop","g":"protein","serv":"4 oz","kcal":200,"p":28,"f":9,"c":0,"gs":{"protein":4},"tf":["grilled","fried","roasted"],"form":"piece","col":"sT","spr":"fillet:sT"}', 1796000000000, 125);
UPDATE catalog_foods SET sort = 125 WHERE id = 'pork_chop';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('salmon', '{"name":"Salmon","g":"protein","serv":"4 oz","kcal":230,"p":25,"f":14,"c":0,"gs":{"protein":3},"tf":["grilled","roasted","fried"],"form":"piece","col":"sw","avatar":14}', 1796000000000, 126);
UPDATE catalog_foods SET sort = 126 WHERE id = 'salmon';
UPDATE catalog_foods SET data = json_set(data, '$.avatar', json('14')) WHERE id = 'salmon' AND json_extract(data, '$.avatar') IS NULL;
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('tuna', '{"name":"Tuna","g":"protein","serv":"3 oz","kcal":100,"p":22,"f":1,"c":0,"gs":{"protein":3},"tf":["grilled"],"form":"piece","col":"pP","spr":"fillet:pP"}', 1796000000000, 127);
UPDATE catalog_foods SET sort = 127 WHERE id = 'tuna';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('white_fish', '{"name":"White fish","g":"protein","serv":"4 oz","kcal":120,"p":26,"f":1,"c":0,"gs":{"protein":3},"tf":["grilled","fried","roasted"],"form":"piece","col":"wW","spr":"fillet:wW"}', 1796000000000, 128);
UPDATE catalog_foods SET sort = 128 WHERE id = 'white_fish';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('shrimp', '{"name":"Shrimp","g":"protein","serv":"4 oz","kcal":85,"p":20,"f":0.5,"c":0,"gs":{"protein":3},"tf":["grilled","fried"],"form":"piece","col":"so","spr":"shrimp:so"}', 1796000000000, 129);
UPDATE catalog_foods SET sort = 129 WHERE id = 'shrimp';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('tofu', '{"name":"Tofu","g":"protein","serv":"½ cup","kcal":95,"p":10,"f":5,"c":2,"gs":{"protein":1.5},"tf":["fried","grilled","chopped"],"form":"piece","col":"wW"}', 1796000000000, 130);
UPDATE catalog_foods SET sort = 130 WHERE id = 'tofu';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('tempeh', '{"name":"Tempeh","g":"protein","serv":"3 oz","kcal":160,"p":17,"f":9,"c":7,"gs":{"protein":2},"tf":["grilled","sliced"],"form":"piece","col":"tT","spr":"pat:tT"}', 1796000000000, 131);
UPDATE catalog_foods SET sort = 131 WHERE id = 'tempeh';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('beans', '{"name":"Black beans","g":"protein","serv":"½ cup","kcal":115,"p":7.6,"f":0.5,"c":20,"gs":{"protein":1},"tf":[],"form":"bowl","col":"Bb","holds":"bowl","fill":["B","b","R"]}', 1796000000000, 132);
UPDATE catalog_foods SET sort = 132 WHERE id = 'beans';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('lentils', '{"name":"Lentils","g":"protein","serv":"½ cup","kcal":115,"p":9,"f":0.4,"c":20,"gs":{"protein":1},"tf":[],"form":"bowl","col":"Oo","holds":"bowl","fill":["O","o","b"]}', 1796000000000, 133);
UPDATE catalog_foods SET sort = 133 WHERE id = 'lentils';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('chickpeas', '{"name":"Chickpeas","g":"protein","serv":"½ cup","kcal":135,"p":7,"f":2,"c":22,"gs":{"protein":1},"tf":[],"form":"bowl","col":"tT","holds":"bowl","fill":["t","T","c"]}', 1796000000000, 134);
UPDATE catalog_foods SET sort = 134 WHERE id = 'chickpeas';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('chili', '{"name":"Chili","g":"protein","serv":"1 bowl","kcal":260,"p":18,"f":9,"c":28,"gs":{"protein":2,"veg":0.5},"tf":[],"form":"bowl","col":"RB","holds":"bowl","fill":["R","B","r"]}', 1796000000000, 135);
UPDATE catalog_foods SET sort = 135 WHERE id = 'chili';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('almonds', '{"name":"Almonds","g":"protein","serv":"1 oz","kcal":165,"p":6,"f":14,"c":6,"gs":{"protein":1},"tf":[],"form":"piece","col":"Tt"}', 1796000000000, 136);
UPDATE catalog_foods SET sort = 136 WHERE id = 'almonds';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('walnuts', '{"name":"Walnuts","g":"protein","serv":"1 oz","kcal":185,"p":4.3,"f":18,"c":4,"gs":{"protein":1},"tf":[],"form":"piece","col":"tB","spr":"cluster:tB"}', 1796000000000, 137);
UPDATE catalog_foods SET sort = 137 WHERE id = 'walnuts';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('peanuts', '{"name":"Peanuts","g":"protein","serv":"1 oz","kcal":160,"p":7,"f":14,"c":5,"gs":{"protein":1},"tf":[],"form":"piece","col":"tT","spr":"seeds:tT"}', 1796000000000, 138);
UPDATE catalog_foods SET sort = 138 WHERE id = 'peanuts';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('cashews', '{"name":"Cashews","g":"protein","serv":"1 oz","kcal":155,"p":5,"f":12,"c":9,"gs":{"protein":1},"tf":[],"form":"piece","col":"cT","spr":"cluster:cT"}', 1796000000000, 139);
UPDATE catalog_foods SET sort = 139 WHERE id = 'cashews';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('peanut', '{"name":"Peanut butter","g":"protein","serv":"2 tbsp","kcal":190,"p":7,"f":16,"c":7,"gs":{"protein":1},"tf":[],"form":"piece","col":"bB","spr":"spread:bB"}', 1796000000000, 140);
UPDATE catalog_foods SET sort = 140 WHERE id = 'peanut';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('almond_butter', '{"name":"Almond butter","g":"protein","serv":"2 tbsp","kcal":195,"p":7,"f":18,"c":6,"gs":{"protein":1},"tf":[],"form":"piece","col":"tT","spr":"spread:tT"}', 1796000000000, 141);
UPDATE catalog_foods SET sort = 141 WHERE id = 'almond_butter';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('cheese', '{"name":"Cheese slice","g":"dairy","serv":"1 slice","kcal":115,"p":7,"f":9,"c":0.4,"gs":{"dairy":0.5},"tf":["grated"],"form":"piece","col":"yY","spr":"cheese_slice"}', 1796000000000, 142);
UPDATE catalog_foods SET sort = 142 WHERE id = 'cheese';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('mozzarella', '{"name":"Mozzarella","g":"dairy","serv":"1 oz","kcal":85,"p":6,"f":6,"c":1,"gs":{"dairy":0.5},"tf":["sliced","grated"],"form":"piece","col":"wW","spr":"pat:wW"}', 1796000000000, 143);
UPDATE catalog_foods SET sort = 143 WHERE id = 'mozzarella';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('parmesan', '{"name":"Parmesan","g":"dairy","serv":"2 tbsp","kcal":42,"p":4,"f":3,"c":0,"gs":{"dairy":0.25},"tf":[],"form":"piece","col":"cy","spr":"seeds:cy"}', 1796000000000, 144);
UPDATE catalog_foods SET sort = 144 WHERE id = 'parmesan';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('feta', '{"name":"Feta","g":"dairy","serv":"¼ cup","kcal":100,"p":5,"f":8,"c":1.5,"gs":{"dairy":0.5},"tf":[],"form":"piece","col":"wW","spr":"dice:wW"}', 1796000000000, 145);
UPDATE catalog_foods SET sort = 145 WHERE id = 'feta';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('yogurt', '{"name":"Yogurt","g":"dairy","serv":"1 cup","kcal":150,"p":8,"f":4,"c":17,"gs":{"dairy":1},"tf":[],"form":"bowl","col":"wc","holds":"bowl","fill":["w","c","p"],"smooth":1}', 1796000000000, 146);
UPDATE catalog_foods SET sort = 146 WHERE id = 'yogurt';
UPDATE catalog_foods SET data = json_set(data, '$.smooth', json('1')) WHERE id = 'yogurt' AND json_extract(data, '$.smooth') IS NULL;
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('greek_yogurt', '{"name":"Greek yogurt","g":"dairy","serv":"1 cup","kcal":130,"p":17,"f":4,"c":8,"gs":{"dairy":1},"tf":[],"form":"bowl","col":"wW","holds":"bowl","fill":["w","w","c"],"smooth":1,"starter":10}', 1796000000000, 147);
UPDATE catalog_foods SET sort = 147 WHERE id = 'greek_yogurt';
UPDATE catalog_foods SET data = json_set(data, '$.smooth', json('1')) WHERE id = 'greek_yogurt' AND json_extract(data, '$.smooth') IS NULL;
UPDATE catalog_foods SET data = json_set(data, '$.starter', json('10')) WHERE id = 'greek_yogurt' AND json_extract(data, '$.starter') IS NULL;
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('greek_yogurt_ff', '{"name":"Fat-free Greek yogurt","g":"dairy","serv":"1 cup","kcal":145,"p":25,"f":0.9,"c":9,"gs":{"dairy":1},"tf":[],"form":"bowl","col":"wW","holds":"bowl","fill":["w","w","W"],"smooth":1}', 1796000000000, 148);
UPDATE catalog_foods SET sort = 148 WHERE id = 'greek_yogurt_ff';
UPDATE catalog_foods SET data = json_set(data, '$.smooth', json('1')) WHERE id = 'greek_yogurt_ff' AND json_extract(data, '$.smooth') IS NULL;
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('cottage_cheese', '{"name":"Cottage cheese","g":"dairy","serv":"½ cup","kcal":110,"p":12,"f":5,"c":4,"gs":{"dairy":0.5},"tf":[],"form":"bowl","col":"wc","holds":"bowl","fill":["w","c","W"]}', 1796000000000, 149);
UPDATE catalog_foods SET sort = 149 WHERE id = 'cottage_cheese';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('kefir', '{"name":"Kefir","g":"dairy","serv":"1 cup","kcal":110,"p":10,"f":2.5,"c":12,"gs":{"dairy":1},"tf":[],"form":"drink","col":"Wc","spr":"glass:Wc"}', 1796000000000, 150);
UPDATE catalog_foods SET sort = 150 WHERE id = 'kefir';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('mayo', '{"name":"Mayo","g":"topping","serv":"1 tbsp","kcal":90,"p":0,"f":10,"c":0,"gs":{},"tf":[],"form":"piece","col":"cW","spr":"dollop:cW"}', 1796000000000, 151);
UPDATE catalog_foods SET sort = 151 WHERE id = 'mayo';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('ketchup', '{"name":"Ketchup","g":"topping","serv":"1 tbsp","kcal":20,"p":0.2,"f":0,"c":5,"gs":{},"tf":[],"form":"piece","col":"rR","spr":"bottle:rcR"}', 1796000000000, 152);
UPDATE catalog_foods SET sort = 152 WHERE id = 'ketchup';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('mustard', '{"name":"Mustard","g":"topping","serv":"1 tsp","kcal":5,"p":0.3,"f":0.3,"c":0.3,"gs":{},"tf":[],"form":"piece","col":"yY","spr":"bottle:ycY"}', 1796000000000, 153);
UPDATE catalog_foods SET sort = 153 WHERE id = 'mustard';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('bbq_sauce', '{"name":"BBQ sauce","g":"topping","serv":"2 tbsp","kcal":60,"p":0,"f":0,"c":14,"gs":{},"tf":[],"form":"piece","col":"Bb","spr":"bottle:Bcb"}', 1796000000000, 154);
UPDATE catalog_foods SET sort = 154 WHERE id = 'bbq_sauce';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('hot_sauce', '{"name":"Hot sauce","g":"topping","serv":"1 tsp","kcal":1,"p":0,"f":0,"c":0,"gs":{},"tf":[],"form":"piece","col":"Rr","spr":"bottle:Rcy"}', 1796000000000, 155);
UPDATE catalog_foods SET sort = 155 WHERE id = 'hot_sauce';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('soy_sauce', '{"name":"Soy sauce","g":"topping","serv":"1 tbsp","kcal":9,"p":1.3,"f":0,"c":0.8,"gs":{},"tf":[],"form":"piece","col":"BB","spr":"bottle:Bcr"}', 1796000000000, 156);
UPDATE catalog_foods SET sort = 156 WHERE id = 'soy_sauce';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('ranch', '{"name":"Ranch","g":"topping","serv":"2 tbsp","kcal":130,"p":0.4,"f":13,"c":2,"gs":{},"tf":[],"form":"piece","col":"wW","spr":"bottle:wgG"}', 1796000000000, 157);
UPDATE catalog_foods SET sort = 157 WHERE id = 'ranch';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('vinaigrette', '{"name":"Vinaigrette","g":"topping","serv":"2 tbsp","kcal":140,"p":0,"f":15,"c":1,"gs":{},"tf":[],"form":"piece","col":"yY","spr":"bottle:yGg"}', 1796000000000, 158);
UPDATE catalog_foods SET sort = 158 WHERE id = 'vinaigrette';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('olive_oil', '{"name":"Olive oil","g":"topping","serv":"1 tbsp","kcal":120,"p":0,"f":14,"c":0,"gs":{},"tf":[],"form":"piece","col":"lG","spr":"bottle:lyG"}', 1796000000000, 159);
UPDATE catalog_foods SET sort = 159 WHERE id = 'olive_oil';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('salsa', '{"name":"Salsa","g":"topping","serv":"2 tbsp","kcal":10,"p":0.5,"f":0,"c":2,"gs":{"veg":0.25},"tf":[],"form":"piece","col":"rg","spr":"dollop:rg"}', 1796000000000, 160);
UPDATE catalog_foods SET sort = 160 WHERE id = 'salsa';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('guacamole', '{"name":"Guacamole","g":"topping","serv":"2 tbsp","kcal":50,"p":0.6,"f":4.5,"c":3,"gs":{"veg":0.25},"tf":[],"form":"piece","col":"lG","spr":"dollop:lG"}', 1796000000000, 161);
UPDATE catalog_foods SET sort = 161 WHERE id = 'guacamole';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('hummus', '{"name":"Hummus","g":"topping","serv":"2 tbsp","kcal":70,"p":2,"f":5,"c":4,"gs":{"protein":0.5},"tf":[],"form":"piece","col":"tT","spr":"dollop:tT"}', 1796000000000, 162);
UPDATE catalog_foods SET sort = 162 WHERE id = 'hummus';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('pesto', '{"name":"Pesto","g":"topping","serv":"1 tbsp","kcal":80,"p":1.5,"f":8,"c":1,"gs":{},"tf":[],"form":"piece","col":"gG","spr":"dollop:gG"}', 1796000000000, 163);
UPDATE catalog_foods SET sort = 163 WHERE id = 'pesto';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('gravy', '{"name":"Gravy","g":"topping","serv":"¼ cup","kcal":30,"p":1,"f":1.5,"c":3,"gs":{},"tf":[],"form":"piece","col":"bB","spr":"dollop:bB"}', 1796000000000, 164);
UPDATE catalog_foods SET sort = 164 WHERE id = 'gravy';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('butter', '{"name":"Butter","g":"topping","serv":"1 tbsp","kcal":100,"p":0,"f":11,"c":0,"gs":{},"tf":[],"form":"piece","col":"cy","spr":"pat:cy"}', 1796000000000, 165);
UPDATE catalog_foods SET sort = 165 WHERE id = 'butter';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('cream_cheese', '{"name":"Cream cheese","g":"topping","serv":"1 tbsp","kcal":50,"p":1,"f":5,"c":1,"gs":{"dairy":0.1},"tf":[],"form":"piece","col":"wW","spr":"dollop:wW"}', 1796000000000, 166);
UPDATE catalog_foods SET sort = 166 WHERE id = 'cream_cheese';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('sour_cream', '{"name":"Sour cream","g":"topping","serv":"2 tbsp","kcal":60,"p":0.7,"f":6,"c":1,"gs":{"dairy":0.1},"tf":[],"form":"piece","col":"wc","spr":"dollop:wc"}', 1796000000000, 167);
UPDATE catalog_foods SET sort = 167 WHERE id = 'sour_cream';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('whipped_cream', '{"name":"Whipped cream","g":"topping","serv":"2 tbsp","kcal":20,"p":0.2,"f":1.7,"c":1,"gs":{},"tf":[],"form":"piece","col":"wW","spr":"dollop:wu"}', 1796000000000, 168);
UPDATE catalog_foods SET sort = 168 WHERE id = 'whipped_cream';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('honey', '{"name":"Honey","g":"topping","serv":"1 tbsp","kcal":64,"p":0,"f":0,"c":17,"gs":{},"tf":[],"form":"piece","col":"yo","spr":"dollop:yo"}', 1796000000000, 169);
UPDATE catalog_foods SET sort = 169 WHERE id = 'honey';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('maple_syrup', '{"name":"Maple syrup","g":"topping","serv":"1 tbsp","kcal":52,"p":0,"f":0,"c":13,"gs":{},"tf":[],"form":"piece","col":"oO","spr":"dollop:oO"}', 1796000000000, 170);
UPDATE catalog_foods SET sort = 170 WHERE id = 'maple_syrup';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('jam', '{"name":"Jam","g":"topping","serv":"1 tbsp","kcal":50,"p":0,"f":0,"c":13,"gs":{},"tf":[],"form":"piece","col":"rR","spr":"dollop:rR"}', 1796000000000, 171);
UPDATE catalog_foods SET sort = 171 WHERE id = 'jam';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('jelly', '{"name":"Grape jelly","g":"topping","serv":"1 tbsp","kcal":56,"p":0,"f":0,"c":15,"gs":{},"tf":[],"form":"piece","col":"mB","spr":"dollop:mB"}', 1796000000000, 172);
UPDATE catalog_foods SET sort = 172 WHERE id = 'jelly';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('choc_spread', '{"name":"Chocolate spread","g":"topping","serv":"1 tbsp","kcal":100,"p":1,"f":6,"c":11,"gs":{},"tf":[],"form":"piece","col":"Bb","spr":"spread:Bb"}', 1796000000000, 173);
UPDATE catalog_foods SET sort = 173 WHERE id = 'choc_spread';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('pickles', '{"name":"Pickles","g":"topping","serv":"4 slices","kcal":4,"p":0.1,"f":0.1,"c":0.8,"gs":{"veg":0.1},"tf":[],"form":"piece","col":"gG","spr":"coin:gGl"}', 1796000000000, 174);
UPDATE catalog_foods SET sort = 174 WHERE id = 'pickles';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('olives', '{"name":"Olives","g":"topping","serv":"5 olives","kcal":25,"p":0.2,"f":2.5,"c":1,"gs":{},"tf":["sliced"],"form":"piece","col":"GB","spr":"cluster:GB"}', 1796000000000, 175);
UPDATE catalog_foods SET sort = 175 WHERE id = 'olives';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('jalapeno', '{"name":"Jalapeños","g":"topping","serv":"5 slices","kcal":4,"p":0.1,"f":0.1,"c":0.9,"gs":{},"tf":[],"form":"piece","col":"gG","spr":"coin:gGc"}', 1796000000000, 176);
UPDATE catalog_foods SET sort = 176 WHERE id = 'jalapeno';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('sesame', '{"name":"Sesame seeds","g":"topping","serv":"1 tbsp","kcal":50,"p":1.6,"f":4.5,"c":2,"gs":{},"tf":[],"form":"piece","col":"cT","spr":"seeds:cT"}', 1796000000000, 177);
UPDATE catalog_foods SET sort = 177 WHERE id = 'sesame';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('chia', '{"name":"Chia seeds","g":"topping","serv":"1 tbsp","kcal":60,"p":2,"f":4,"c":5,"gs":{},"tf":[],"form":"piece","col":"Bw","spr":"seeds:Bw"}', 1796000000000, 178);
UPDATE catalog_foods SET sort = 178 WHERE id = 'chia';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('cinnamon', '{"name":"Cinnamon","g":"topping","serv":"1 tsp","kcal":6,"p":0.1,"f":0,"c":2,"gs":{},"tf":[],"form":"piece","col":"bB","spr":"seeds:bB"}', 1796000000000, 179);
UPDATE catalog_foods SET sort = 179 WHERE id = 'cinnamon';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('water', '{"name":"Water","g":"drink","serv":"1 glass","kcal":0,"p":0,"f":0,"c":0,"gs":{},"tf":[],"form":"drink","col":"tT","spr":"glass:uU"}', 1796000000000, 180);
UPDATE catalog_foods SET sort = 180 WHERE id = 'water';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('sparkling', '{"name":"Sparkling water","g":"drink","serv":"1 can","kcal":0,"p":0,"f":0,"c":0,"gs":{},"tf":[],"form":"drink","col":"tT","spr":"can:uWw"}', 1796000000000, 181);
UPDATE catalog_foods SET sort = 181 WHERE id = 'sparkling';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('coffee', '{"name":"Coffee","g":"drink","serv":"1 cup","kcal":5,"p":0.3,"f":0,"c":0,"gs":{},"tf":[],"form":"drink","col":"tT","spr":"mug:bB","starter":1}', 1796000000000, 182);
UPDATE catalog_foods SET sort = 182 WHERE id = 'coffee';
UPDATE catalog_foods SET data = json_set(data, '$.starter', json('1')) WHERE id = 'coffee' AND json_extract(data, '$.starter') IS NULL;
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('latte', '{"name":"Latte","g":"drink","serv":"12 oz","kcal":130,"p":7,"f":5,"c":13,"gs":{"dairy":0.5},"tf":[],"form":"drink","col":"tT","spr":"mug:tT"}', 1796000000000, 183);
UPDATE catalog_foods SET sort = 183 WHERE id = 'latte';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('tea', '{"name":"Tea","g":"drink","serv":"1 cup","kcal":2,"p":0,"f":0,"c":0,"gs":{},"tf":[],"form":"drink","col":"tT","spr":"mug:oO"}', 1796000000000, 184);
UPDATE catalog_foods SET sort = 184 WHERE id = 'tea';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('hot_cocoa', '{"name":"Hot cocoa","g":"drink","serv":"1 cup","kcal":190,"p":7,"f":6,"c":27,"gs":{"dairy":0.5},"tf":[],"form":"drink","col":"tT","spr":"mug:BB"}', 1796000000000, 185);
UPDATE catalog_foods SET sort = 185 WHERE id = 'hot_cocoa';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('milk', '{"name":"Milk","g":"drink","serv":"1 cup","kcal":120,"p":8,"f":5,"c":12,"gs":{"dairy":1},"tf":[],"form":"drink","col":"tT","spr":"glass:wW"}', 1796000000000, 186);
UPDATE catalog_foods SET sort = 186 WHERE id = 'milk';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('choc_milk', '{"name":"Chocolate milk","g":"drink","serv":"1 cup","kcal":200,"p":8,"f":5,"c":30,"gs":{"dairy":1},"tf":[],"form":"drink","col":"tT","spr":"glass:bB"}', 1796000000000, 187);
UPDATE catalog_foods SET sort = 187 WHERE id = 'choc_milk';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('oat_milk', '{"name":"Oat milk","g":"drink","serv":"1 cup","kcal":120,"p":3,"f":5,"c":16,"gs":{},"tf":[],"form":"drink","col":"tT","spr":"glass:ct"}', 1796000000000, 188);
UPDATE catalog_foods SET sort = 188 WHERE id = 'oat_milk';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('juice', '{"name":"Orange juice","g":"drink","serv":"1 cup","kcal":110,"p":1.7,"f":0.5,"c":26,"gs":{"fruit":1},"tf":[],"form":"drink","col":"tT","spr":"glass:oO"}', 1796000000000, 189);
UPDATE catalog_foods SET sort = 189 WHERE id = 'juice';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('apple_juice', '{"name":"Apple juice","g":"drink","serv":"1 cup","kcal":115,"p":0.2,"f":0.3,"c":28,"gs":{"fruit":1},"tf":[],"form":"drink","col":"tT","spr":"glass:yY"}', 1796000000000, 190);
UPDATE catalog_foods SET sort = 190 WHERE id = 'apple_juice';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('smoothie', '{"name":"Smoothie","g":"drink","serv":"12 oz","kcal":180,"p":4,"f":2,"c":38,"gs":{"fruit":1},"tf":[],"form":"drink","col":"tT","spr":"glass:pP"}', 1796000000000, 191);
UPDATE catalog_foods SET sort = 191 WHERE id = 'smoothie';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('protein_shake', '{"name":"Protein shake","g":"drink","serv":"12 oz","kcal":160,"p":25,"f":3,"c":8,"gs":{"protein":3},"tf":[],"form":"drink","col":"tT","spr":"glass:tT"}', 1796000000000, 192);
UPDATE catalog_foods SET sort = 192 WHERE id = 'protein_shake';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('lemonade', '{"name":"Lemonade","g":"drink","serv":"1 cup","kcal":100,"p":0,"f":0,"c":26,"gs":{},"tf":[],"form":"drink","col":"tT","spr":"glass:cy"}', 1796000000000, 193);
UPDATE catalog_foods SET sort = 193 WHERE id = 'lemonade';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('iced_tea', '{"name":"Iced tea","g":"drink","serv":"1 cup","kcal":90,"p":0,"f":0,"c":22,"gs":{},"tf":[],"form":"drink","col":"tT","spr":"glass:OB"}', 1796000000000, 194);
UPDATE catalog_foods SET sort = 194 WHERE id = 'iced_tea';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('kombucha', '{"name":"Kombucha","g":"drink","serv":"1 bottle","kcal":30,"p":0,"f":0,"c":7,"gs":{},"tf":[],"form":"drink","col":"tT","spr":"glass:sO"}', 1796000000000, 195);
UPDATE catalog_foods SET sort = 195 WHERE id = 'kombucha';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('soda', '{"name":"Soda","g":"drink","serv":"1 can","kcal":150,"p":0,"f":0,"c":39,"gs":{},"tf":[],"form":"drink","col":"tT","spr":"can:rWw"}', 1796000000000, 196);
UPDATE catalog_foods SET sort = 196 WHERE id = 'soda';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('diet_soda', '{"name":"Diet soda","g":"drink","serv":"1 can","kcal":0,"p":0,"f":0,"c":0,"gs":{},"tf":[],"form":"drink","col":"tT","spr":"can:WRr"}', 1796000000000, 197);
UPDATE catalog_foods SET sort = 197 WHERE id = 'diet_soda';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('beer', '{"name":"Beer","g":"drink","serv":"12 oz","kcal":150,"p":1.6,"f":0,"c":13,"gs":{},"tf":[],"form":"drink","col":"tT","spr":"can:ycB"}', 1796000000000, 198);
UPDATE catalog_foods SET sort = 198 WHERE id = 'beer';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('red_wine', '{"name":"Red wine","g":"drink","serv":"5 oz","kcal":125,"p":0,"f":0,"c":4,"gs":{},"tf":[],"form":"drink","col":"tT","spr":"wineglass:R"}', 1796000000000, 199);
UPDATE catalog_foods SET sort = 199 WHERE id = 'red_wine';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('white_wine', '{"name":"White wine","g":"drink","serv":"5 oz","kcal":120,"p":0,"f":0,"c":4,"gs":{},"tf":[],"form":"drink","col":"tT","spr":"wineglass:y"}', 1796000000000, 200);
UPDATE catalog_foods SET sort = 200 WHERE id = 'white_wine';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('milkshake', '{"name":"Milkshake","g":"drink","serv":"16 oz","kcal":500,"p":11,"f":18,"c":70,"gs":{"dairy":1},"tf":[],"form":"drink","col":"cw","spr":"glass:cw"}', 1796000000000, 201);
UPDATE catalog_foods SET sort = 201 WHERE id = 'milkshake';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('sports_drink', '{"name":"Sports drink","g":"drink","serv":"20 oz","kcal":140,"p":0,"f":0,"c":36,"gs":{},"tf":[],"form":"drink","col":"lg","spr":"glass:lg"}', 1796000000000, 202);
UPDATE catalog_foods SET sort = 202 WHERE id = 'sports_drink';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('cookie', '{"name":"Cookie","g":"treat","serv":"1 cookie","kcal":160,"p":2,"f":8,"c":21,"gs":{},"tf":[],"form":"piece","col":"tT"}', 1796000000000, 203);
UPDATE catalog_foods SET sort = 203 WHERE id = 'cookie';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('chocolate', '{"name":"Chocolate","g":"treat","serv":"1 oz","kcal":155,"p":2,"f":9,"c":17,"gs":{},"tf":[],"form":"piece","col":"bB","spr":"bar:bB"}', 1796000000000, 204);
UPDATE catalog_foods SET sort = 204 WHERE id = 'chocolate';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('dark_chocolate', '{"name":"Dark chocolate","g":"treat","serv":"1 oz","kcal":170,"p":2.2,"f":12,"c":13,"gs":{},"tf":[],"form":"piece","col":"BB","spr":"bar:BB"}', 1796000000000, 205);
UPDATE catalog_foods SET sort = 205 WHERE id = 'dark_chocolate';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('brownie', '{"name":"Brownie","g":"treat","serv":"1 piece","kcal":230,"p":3,"f":11,"c":30,"gs":{},"tf":[],"form":"piece","col":"bB","spr":"pat:bB"}', 1796000000000, 206);
UPDATE catalog_foods SET sort = 206 WHERE id = 'brownie';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('cake', '{"name":"Cake","g":"treat","serv":"1 slice","kcal":350,"p":4,"f":15,"c":50,"gs":{},"tf":[],"form":"piece","col":"tp","spr":"cake:tpw"}', 1796000000000, 207);
UPDATE catalog_foods SET sort = 207 WHERE id = 'cake';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('pie', '{"name":"Pie","g":"treat","serv":"1 slice","kcal":300,"p":3,"f":14,"c":42,"gs":{},"tf":[],"form":"piece","col":"yT","spr":"wedge:yTb"}', 1796000000000, 208);
UPDATE catalog_foods SET sort = 208 WHERE id = 'pie';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('cheesecake', '{"name":"Cheesecake","g":"treat","serv":"1 slice","kcal":400,"p":7,"f":28,"c":32,"gs":{"dairy":0.5},"tf":[],"form":"piece","col":"cT","spr":"wedge:cTy"}', 1796000000000, 209);
UPDATE catalog_foods SET sort = 209 WHERE id = 'cheesecake';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('donut', '{"name":"Donut","g":"treat","serv":"1 donut","kcal":250,"p":3,"f":14,"c":30,"gs":{},"tf":[],"form":"piece","col":"tp","spr":"donut:tTp"}', 1796000000000, 210);
UPDATE catalog_foods SET sort = 210 WHERE id = 'donut';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('muffin', '{"name":"Muffin","g":"treat","serv":"1 muffin","kcal":380,"p":6,"f":15,"c":55,"gs":{"grain":1},"tf":[],"form":"piece","col":"tT","spr":"muffin:tum"}', 1796000000000, 211);
UPDATE catalog_foods SET sort = 211 WHERE id = 'muffin';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('cupcake', '{"name":"Cupcake","g":"treat","serv":"1 cupcake","kcal":240,"p":2,"f":10,"c":35,"gs":{},"tf":[],"form":"piece","col":"pP","spr":"muffin:pum"}', 1796000000000, 212);
UPDATE catalog_foods SET sort = 212 WHERE id = 'cupcake';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('ice_cream', '{"name":"Vanilla ice cream","g":"treat","serv":"1 scoop","kcal":140,"p":2.5,"f":7,"c":16,"gs":{"dairy":0.5},"tf":[],"form":"piece","col":"cW","spr":"cone:cWt"}', 1796000000000, 213);
UPDATE catalog_foods SET sort = 213 WHERE id = 'ice_cream';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('choc_ice_cream', '{"name":"Chocolate ice cream","g":"treat","serv":"1 scoop","kcal":145,"p":2.5,"f":7,"c":17,"gs":{"dairy":0.5},"tf":[],"form":"piece","col":"bB","spr":"cone:bBt"}', 1796000000000, 214);
UPDATE catalog_foods SET sort = 214 WHERE id = 'choc_ice_cream';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('strawberry_ice_cream', '{"name":"Strawberry ice cream","g":"treat","serv":"1 scoop","kcal":130,"p":2,"f":6,"c":17,"gs":{"dairy":0.5},"tf":[],"form":"piece","col":"pP","spr":"cone:pPt"}', 1796000000000, 215);
UPDATE catalog_foods SET sort = 215 WHERE id = 'strawberry_ice_cream';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('chips', '{"name":"Potato chips","g":"treat","serv":"1 oz","kcal":150,"p":2,"f":10,"c":15,"gs":{},"tf":[],"form":"piece","col":"yY","spr":"chips:yrY"}', 1796000000000, 216);
UPDATE catalog_foods SET sort = 216 WHERE id = 'chips';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('tortilla_chips', '{"name":"Tortilla chips","g":"treat","serv":"1 oz","kcal":140,"p":2,"f":7,"c":18,"gs":{"grain":1},"tf":[],"form":"piece","col":"oO","spr":"chips:oyO"}', 1796000000000, 217);
UPDATE catalog_foods SET sort = 217 WHERE id = 'tortilla_chips';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('gummies', '{"name":"Gummy candy","g":"treat","serv":"1 handful","kcal":100,"p":2,"f":0,"c":23,"gs":{},"tf":[],"form":"piece","col":"rp","spr":"cluster:rp"}', 1796000000000, 218);
UPDATE catalog_foods SET sort = 218 WHERE id = 'gummies';
INSERT OR IGNORE INTO catalog_foods (id, data, updated_at, sort) VALUES ('sprinkles', '{"name":"Sprinkles","g":"treat","serv":"1 tsp","kcal":20,"p":0,"f":1,"c":4,"gs":{},"tf":[],"form":"piece","col":"rm","spr":"seeds:rm"}', 1796000000000, 219);
UPDATE catalog_foods SET sort = 219 WHERE id = 'sprinkles';
INSERT OR IGNORE INTO catalog_sprites (name, grid, updated_at) VALUES ('apple', '
.....G......
....kGk.....
..kkkbkkk...
.krrrrrrrRk.
krrwrrrrrrRk
krwrrrrrrrRk
krrrrrrrrrRk
krrrrrrrrrRk
krrrrrrrrRRk
.krrrrrrRRk.
..kRRkkRRk..
...kk..kk...', 1796000000000);
INSERT OR IGNORE INTO catalog_sprites (name, grid, updated_at) VALUES ('banana', '
..........kk
.........kbk
........kyk.
.......kyyk.
......kyyyk.
.....kyyyYk.
...kkyyyyYk.
.kkyyyyyYk..
kyyyyyyYYk..
kYyyyyYYk...
.kkYYYkk....
...kkk......', 1796000000000);
INSERT OR IGNORE INTO catalog_sprites (name, grid, updated_at) VALUES ('banana_coins', '
.kkk...kkk..
kcycy.kcyck.
kyYyk.kyYyk.
kcyck.kcyck.
.kkkkkk.kk..
...kcyck....
...kyYyk....
...kcyck....
....kkk.....', 1796000000000);
INSERT OR IGNORE INTO catalog_sprites (name, grid, updated_at) VALUES ('strawberry', '
...kGgGk....
..kGgGgGk...
.krrGgrrrk..
krrrrrrcrrk.
krcrrrrrrrk.
krrrrcrrrrk.
.krrrrrrck..
.krcrrrrrk..
..krrrcrk...
...krrrk....
....kkk.....', 1796000000000);
INSERT OR IGNORE INTO catalog_sprites (name, grid, updated_at) VALUES ('blueberries', '
....kkk.....
...kmmmk....
..kmmwmmk...
.kkkmmkkkk..
kmmmkkmmmmk.
kmwmmkmwmmk.
kmmmmkmmmmk.
.kkkk.kkkk..', 1796000000000);
INSERT OR IGNORE INTO catalog_sprites (name, grid, updated_at) VALUES ('orange', '
....kGk.....
..kkkGkkk...
.koooooooOk.
kowooooooOk.
kowoooooooOk
koooooooooOk
kooooooooOOk
.koooooooOk.
..kkkkkkkk..', 1796000000000);
INSERT OR IGNORE INTO catalog_sprites (name, grid, updated_at) VALUES ('avocado', '
....kkkk....
...kGllGk...
...kGllGk...
..kGllllGk..
..kGllllGk..
.kGllbbllGk.
.kGlbbBblGk.
kGllbBBbllGk
kGllbBBbllGk
kGlllbblllGk
.kGGllllGGk.
..kkkkkkkk..', 1796000000000);
INSERT OR IGNORE INTO catalog_sprites (name, grid, updated_at) VALUES ('carrot', '
.......kk.kk
......kgGkgk
.......kgGgk
......kkkkGk
.....koooOk.
....koOooOk.
...kooooOk..
...koOoOk...
..koooOk....
..kOoOk.....
.kooOk......
.kkk........', 1796000000000);
INSERT OR IGNORE INTO catalog_sprites (name, grid, updated_at) VALUES ('broccoli', '
...kkkkk....
..kGgggGkk..
.kgggGggggk.
kgGgggggGggk
kggggGgggggk
.kGggggggGk.
..kkklllkk..
....klllk...
....klllk...
....kllk....
.....kk.....', 1796000000000);
INSERT OR IGNORE INTO catalog_sprites (name, grid, updated_at) VALUES ('tomato', '
....kGk.....
..kkGGGkk...
.krGrrrGrk..
krrwrrrrrRk.
krwrrrrrrRk.
krrrrrrrrRk.
krrrrrrrRRk.
.krrrrrRRk..
..kkkkkkk...', 1796000000000);
INSERT OR IGNORE INTO catalog_sprites (name, grid, updated_at) VALUES ('tomato_slice', '
..kkkkkk..
.krrrrrrk.
krRcrrcRrk
krrrRRrrrk
krRcrrcRrk
.krrrrrrk.
..kkkkkk..', 1796000000000);
INSERT OR IGNORE INTO catalog_sprites (name, grid, updated_at) VALUES ('lettuce', '
.kk.kkk.kk..
kgGkgggkgGk.
kgglggglggGk
kGgggGgggggk
.kgglggGggk.
..kkGkkkGk..
...k...k....', 1796000000000);
INSERT OR IGNORE INTO catalog_sprites (name, grid, updated_at) VALUES ('potato', '
...kkkkk....
.kk21112kk..
k211113112k.
k113111112k.
k111111312k.
k211131112k.
.k2111122k..
..kkkkkkk...', 1796000000000);
INSERT OR IGNORE INTO catalog_sprites (name, grid, updated_at) VALUES ('potato_mash', '
....kkkk....
..kkyyyykk..
.kccyyyyYcck
kcwcccccccck
kcccccccccTk
.kcccccTTTk.
..kkkkkkkk..', 1796000000000);
INSERT OR IGNORE INTO catalog_sprites (name, grid, updated_at) VALUES ('fries', '
..k.k..k....
.kyky.kyk...
.kykykkyk.k.
.kykykyykkyk
kkyyyyyyyyk.
krrrrrrrrrk.
krrwrrrrrrk.
krrrrrrrrrk.
.kkkkkkkkk..', 1796000000000);
INSERT OR IGNORE INTO catalog_sprites (name, grid, updated_at) VALUES ('bread', '
..kkkkkkkk..
.k22222222k.
k2111111112k
k2111111112k
.k21111112k.
.k21111112k.
.k21111112k.
.k21111112k.
.k22222222k.
..kkkkkkkk..', 1796000000000);
INSERT OR IGNORE INTO catalog_sprites (name, grid, updated_at) VALUES ('bun_top', '
...kkkkkk...
.kkTTTTTTkk.
kTTcTTTTcTTk
kTcTTTTcTTTk
kTTTTcTTTTTk
kTTTTTTTTTTk
.kkkkkkkkkk.', 1796000000000);
INSERT OR IGNORE INTO catalog_sprites (name, grid, updated_at) VALUES ('pizza', '
kkkkkkkkkk..
kTTTTTTTTk..
.kyryyyrk...
.kyyyryyk...
..kyryyk....
..kyyyk.....
...kyrk.....
...kyk......
....k.......', 1796000000000);
INSERT OR IGNORE INTO catalog_sprites (name, grid, updated_at) VALUES ('egg_whole', '
....kkkk....
...kwwwwk...
..kwwwwwWk..
.kwwwwwwwWk.
.kwwwwwwwWk.
.kwwwwwwWWk.
.kwwwwwwWWk.
..kwwwwWWk..
...kkkkkk...', 1796000000000);
INSERT OR IGNORE INTO catalog_sprites (name, grid, updated_at) VALUES ('egg_fried', '
...kkkk.....
..kwwwwkk...
.kwwwwwwwk..
kwwwkkkwwwk.
kwwkyyyykwk.
kwwkyycykwwk
kwwkyyyykwwk
.kwwkkkkwwk.
.kwwwwwwwwk.
..kkwwwwkk..
....kkkk....', 1796000000000);
INSERT OR IGNORE INTO catalog_sprites (name, grid, updated_at) VALUES ('egg_boiled', '
.kkk...kkk.
kwwwk.kwwwk
kwyyk.kyywk
kwyyk.kyywk
kwwwk.kwwwk
.kkk...kkk.', 1796000000000);
INSERT OR IGNORE INTO catalog_sprites (name, grid, updated_at) VALUES ('egg_scrambled', '
..kk.kkk....
.kyykyyykk..
kyyyycyyyyk.
kycyyyyyycyk
.kyyyyccyyk.
kyyyyyyyyyk.
.kkyyykkyk..
...kkk..k...', 1796000000000);
INSERT OR IGNORE INTO catalog_sprites (name, grid, updated_at) VALUES ('ham', '
..kkkkkkk..
.kpppppppk.
kpwpppPpppk
kppppppppPk
kpPpppppPpk
.kpppppPpk.
..kkkkkkk..', 1796000000000);
INSERT OR IGNORE INTO catalog_sprites (name, grid, updated_at) VALUES ('patty', '
..kkkkkkkk..
.kBBbBBBbBk.
kBbBBBbBBBBk
kBBBbBBBbBBk
.kBBBBbBBBk.
..kkkkkkkk..', 1796000000000);
INSERT OR IGNORE INTO catalog_sprites (name, grid, updated_at) VALUES ('cheese_slice', '
kkkkkkkkkk
kyyyyyyyYk
kyYyyyyyyk
kyyyyyYyyk
kyyyyyyyyk
kyyYyyyyYk
kkkkkkkkkk', 1796000000000);
INSERT OR IGNORE INTO catalog_sprites (name, grid, updated_at) VALUES ('chicken', '
.....kkkk...
....kTTTTk..
...kTttttTk.
..kTtttttTk.
..kTttttTTk.
..kTtttTTk..
...kTTTTk...
..kwkkkk....
.kwwk.......
kwwWk.......
.kwk........
..k.........', 1796000000000);
INSERT OR IGNORE INTO catalog_sprites (name, grid, updated_at) VALUES ('steak', '
..kkkkkkk...
.krrrrrrRkk.
krrrwwrrrrRk
krrrrwwrrrRk
krrrrrrrrRRk
.krrrrrrrRk.
..kkRRRRRk..
....kkkkk...', 1796000000000);
INSERT OR IGNORE INTO catalog_sprites (name, grid, updated_at) VALUES ('salmon', '
...kkkkkkk..
..ksssssssk.
.kswsswsswsk
kssswsswssk.
ksswsswsssk.
.kssswsswsk.
..ksssssssk.
...kkkkkkk..', 1796000000000);
INSERT OR IGNORE INTO catalog_sprites (name, grid, updated_at) VALUES ('tofu', '
...kkkkkkk..
..kwwwwwwWk.
.kwwwwwwWWk.
kkkkkkkkWWk.
kwwwwwwkWWk.
kwwwwwwkWk..
kwwwwwwkk...
kkkkkkkk....', 1796000000000);
INSERT OR IGNORE INTO catalog_sprites (name, grid, updated_at) VALUES ('almonds', '
.kk...kk....
kTTk.kTTk...
kTtTkkTtTk..
kTtTkTttTk..
.kTkkkTtTk..
..kTTk.kk...
.kTttTk.....
.kTttTk.....
..kkkk......', 1796000000000);
INSERT OR IGNORE INTO catalog_sprites (name, grid, updated_at) VALUES ('granola', '
..kk.kk.....
.kTtkbTk.k..
kTtbTtTkkTk.
kbTtTbtTtTk.
.kTkbTtTbk..
..kk.kkkk...', 1796000000000);
INSERT OR IGNORE INTO catalog_sprites (name, grid, updated_at) VALUES ('coffee', '
..k..k......
...k..k.....
..k..k......
kkkkkkkkk...
kBbbbbbBkkk.
kwwwwwwwk.k.
kwwwwwwwk.k.
kwwwwwwWkkk.
kwwwwwWWk...
kwwwwWWWk...
.kkkkkkk....', 1796000000000);
INSERT OR IGNORE INTO catalog_sprites (name, grid, updated_at) VALUES ('tortilla', '
...kkkkk...
.kkcccTckk.
kcTccccccck
kcccccTccck
kccTcccccTk
.kkcccccckk
...kkkkk...', 1796000000000);
INSERT OR IGNORE INTO catalog_sprites (name, grid, updated_at) VALUES ('cookie', '
...kkkkk....
.kkTttTtkk..
kTtBttttBtk.
kttttBtttTk.
kTBtttttBtk.
kttttBttttk.
.kTtttttTk..
..kkkkkkk...', 1796000000000);
INSERT OR IGNORE INTO catalog_sprites (name, grid, updated_at) VALUES ('sandwich', '
..kkkkkkkk..
.kTttttttTk.
kkkkkkkkkkkk
kgGgGgGgGgGk
kppppppppppk
kyyyyyyyyyyk
kkkkkkkkkkkk
.kTttttttTk.
..kkkkkkkk..', 1796000000000);
INSERT OR IGNORE INTO catalog_sprites (name, grid, updated_at) VALUES ('burger', '
...kkkkkk...
.kkTTcTTTkk.
kTTcTTTTcTTk
kkkkkkkkkkkk
kgGgGgGgGgGk
kyyyyyyyyyyk
kBBBBBBBBBBk
kkkkkkkkkkkk
kttttttttttk
.kkkkkkkkkk.', 1796000000000);
INSERT OR IGNORE INTO catalog_sprites (name, grid, updated_at) VALUES ('soup', '
..k..k..k...
...k..k..k..
..k..k..k...
kkkkkkkkkkkk
k1111111111k
k2111111112k
.k22222222k.
..k222222k..
...kkkkkk...', 1796000000000);
INSERT OR IGNORE INTO catalog_sprites (name, grid, updated_at) VALUES ('burrito', '
.......kkk..
.....kk1g1k.
....k1rgy1k.
...k111111k.
..k111111k..
.k111111k...
k111111k....
k11111k.....
.kkkkk......', 1796000000000);
INSERT OR IGNORE INTO catalog_sprites (name, grid, updated_at) VALUES ('taco', '
...kkkkkk...
.kkgrgyrgkk.
k1gryrgyrg1k
k1111111111k
.k11111111k.
..kkkkkkkk..', 1796000000000);
INSERT OR IGNORE INTO catalog_sprites (name, grid, updated_at) VALUES ('sushi', '
..kkkkkkk...
.kBBBBBBBk..
kBwwwwwwwBk.
kBwwsrswwBk.
kBwwwwwwwBk.
.kBBBBBBBk..
..kkkkkkk...', 1796000000000);
INSERT OR IGNORE INTO catalog_sprites (name, grid, updated_at) VALUES ('dumplings', '
....kkk.....
..kkwWwkk...
.kwwWwWwwk..
kwwwwwwwwWk.
kWwwwwwwWWk.
.kkkkkkkkk..', 1796000000000);
INSERT OR IGNORE INTO catalog_sprites (name, grid, updated_at) VALUES ('takeout', '
...k....k...
....k..k....
.kkkkkkkkkk.
.kwwwwwwwWk.
..kwwrrwWk..
..kwwrrwWk..
..kwwwwwWk..
...kkkkkk...', 1796000000000);
INSERT OR IGNORE INTO catalog_sprites (name, grid, updated_at) VALUES ('dish', '
...kkkkkk...
.kkwwwwwwkk.
kwwkkkkkkwwk
kwk111112kwk
kwk131212kwk
kwk112112kwk
kwk122222kwk
kwwkkkkkkwwk
.kkwwwwwwkk.
...kkkkkk...', 1796000000000);
INSERT OR IGNORE INTO catalog_sprites (name, grid, updated_at) VALUES ('hotdog', '
..kkkkkkkk..
.ktttttttTk.
kRrrrrrrrrRk
kRryrryrryRk
kRrrrrrrrrRk
.kttttttttk.
..kkkkkkkk..', 1796000000000);
INSERT OR IGNORE INTO catalog_sprites (name, grid, updated_at) VALUES ('skewer', '
...........k
..........k.
.......kkk..
......k11k..
....kkk1k...
...k22kk....
..k22k......
.kkk........
k...........', 1796000000000);
INSERT OR IGNORE INTO catalog_sprites (name, grid, updated_at) VALUES ('jar', '
..kkkkkk..
..k2222k..
.kkkkkkkk.
.k111111k.
.kw11111k.
.kw11112k.
.k111122k.
.kkkkkkkk.', 1796000000000);
INSERT OR IGNORE INTO catalog_sprites (name, grid, updated_at) VALUES ('fruit', '
.....G......
....kGk.....
..kkkbkkk...
.k11111112k.
k1w11111112k
k1w11111112k
k1111111112k
k1111111122k
k1111111122k
.k11111122k.
..k112222k..
...kkkkkk...', 1796000000000);
INSERT OR IGNORE INTO catalog_sprites (name, grid, updated_at) VALUES ('pear', '
.....bG.....
....kbk.....
....k11k....
...k1112k...
...k1112k...
..k1w1112k..
.k1w111122k.
k1111111122k
k1111111122k
.k11111222k.
..kk2222kk..
....kkkk....', 1796000000000);
INSERT OR IGNORE INTO catalog_sprites (name, grid, updated_at) VALUES ('cluster', '
....kbG.....
...kk1kk....
..k1w1k12k..
..k1111122k.
.k1w1kk1w1k.
.k11122111k.
..kk1w1kkk..
...k1112k...
...kk12kk...
....k12k....
.....kk.....', 1796000000000);
INSERT OR IGNORE INTO catalog_sprites (name, grid, updated_at) VALUES ('cherries', '
......G.....
.....kGG....
....k..k....
...k....k...
..k......k..
.kkk....kkk.
k1w1k..k1w1k
k111k..k111k
k112k..k112k
.kkk....kkk.', 1796000000000);
INSERT OR IGNORE INTO catalog_sprites (name, grid, updated_at) VALUES ('wedge', '
kkkkkkkkkkkk
k2222222222k
k1131111311k
.k11111111k.
.k11131111k.
..k111111k..
..k113111k..
...k1111k...
...k1311k...
....k11k....
.....kk.....', 1796000000000);
INSERT OR IGNORE INTO catalog_sprites (name, grid, updated_at) VALUES ('pineapple', '
...G.G.G....
....GGG.....
.....G......
...kkkkk....
..k12121k...
.k1212121k..
.k2121212k..
.k1212121k..
.k2121212k..
..k12121k...
...kkkkk....', 1796000000000);
INSERT OR IGNORE INTO catalog_sprites (name, grid, updated_at) VALUES ('pepper', '
.....G......
....kGk.....
..kkkGkkk...
.k11w11112k.
k1w11111112k
k1111111112k
k1111111122k
k1111111122k
.k11111122k.
.k1k1112k2k.
..k.kkkk.k..', 1796000000000);
INSERT OR IGNORE INTO catalog_sprites (name, grid, updated_at) VALUES ('onion', '
.....kk.....
....k1k.....
...k111k....
..k11211k...
.k1121211k..
.k1211121k..
.k1211121k..
.k1121211k..
..k11211k...
...kk1kk....
....k.k.....', 1796000000000);
INSERT OR IGNORE INTO catalog_sprites (name, grid, updated_at) VALUES ('mushroom', '
...kkkkkk...
.kk1w11111k.
k11w1131111k
k1111111131k
k1311111111k', 1796000000000);
INSERT OR IGNORE INTO catalog_sprites (name, grid, updated_at) VALUES ('corn', '
.......kk...
......k11k..
.....k1211k.
....k1212k..
...k1212k.G.
..k1212kGG..
.k1212kGG...
k1212kGG....
k212kGG.....
.kkkGG......
...GG.......', 1796000000000);
INSERT OR IGNORE INTO catalog_sprites (name, grid, updated_at) VALUES ('coin', '
...kkkkkk...
.kk222222kk.
.k21111112k.
k2113113112k
k2111331112k
k2131111312k
k2111331112k
k2113113112k
.k21111112k.
.kk222222kk.
...kkkkkk...', 1796000000000);
INSERT OR IGNORE INTO catalog_sprites (name, grid, updated_at) VALUES ('stalk', '
..k...k...k.
.kGk.kGk.kGk
.kGk.kGk.kGk
.k1k.k2k.k1k
.k2k.k1k.k2k
.k1k.k1k.k1k
kTTTTTTTTTTk
.k1k.k1k.k1k
.k1k.k1k.k1k
.k1k.k1k.k1k
.kkk.kkk.kkk', 1796000000000);
INSERT OR IGNORE INTO catalog_sprites (name, grid, updated_at) VALUES ('beans', '
..kkkkkkkk..
.k1l11l11lk.
kG22222222k.
.kkkkkkkkk..
...kkkkkkkk.
..k1l11l11lk
.kG22222222k
..kkkkkkkkk.
.kkkkkkkk...
k1l11l11lk..
G22222222k..
kkkkkkkkk...', 1796000000000);
INSERT OR IGNORE INTO catalog_sprites (name, grid, updated_at) VALUES ('celery', '
..G.GG.G.G..
.GGGGGGGGGG.
..GGGkkGGG..
...kk11kk...
...k1212k...
...k1212k...
...k1212k...
...k1212k...
...k1212k...
...k2222k...
....kkkk....', 1796000000000);
INSERT OR IGNORE INTO catalog_sprites (name, grid, updated_at) VALUES ('leaf', '
.kk.kkk.kk..
k12k111k12k.
k1131113112k
k2111211111k
.k1131121k..
..kk2kkk2k..
...k...k....', 1796000000000);
INSERT OR IGNORE INTO catalog_sprites (name, grid, updated_at) VALUES ('croissant', '
....kkkk....
..kk1221kk..
.k11211211k.
k1121111211k
k1211..1121k
.kk1k..k1kk.
...k....k...', 1796000000000);
INSERT OR IGNORE INTO catalog_sprites (name, grid, updated_at) VALUES ('muffin', '
...kkkkkk...
.kk131113kk.
k1131111131k
k1111311111k', 1796000000000);
INSERT OR IGNORE INTO catalog_sprites (name, grid, updated_at) VALUES ('cracker', '
kkkkkkkkkk
k12111121k
k11111111k
k11211211k
k11111111k
k12111121k
k11111111k
kkkkkkkkkk', 1796000000000);
INSERT OR IGNORE INTO catalog_sprites (name, grid, updated_at) VALUES ('pretzel', '
..kkk..kkk..
.k111kk111k.
k1kk1111kk1k
k1k.k11k.k1k
k1k..kk..k1k
.k1k.kk.k1k.
..k11kk11k..
...kk..kk...', 1796000000000);
INSERT OR IGNORE INTO catalog_sprites (name, grid, updated_at) VALUES ('bacon', '
..........kk
........kk1k
......kk121k
....kk1212k.
..kk1212kk..
kk1212kk....
k121kk......
k1kk........
kk..........', 1796000000000);
INSERT OR IGNORE INTO catalog_sprites (name, grid, updated_at) VALUES ('sausage', '
.kkkkkkkkk..
k1ww1111112k
k1111111122k
k1111111222k
.kkkkkkkkkk.', 1796000000000);
INSERT OR IGNORE INTO catalog_sprites (name, grid, updated_at) VALUES ('fillet', '
...kkkkkk...
.kk1w11112k.
k1w11111112k
k1111111122k
k1111111122k
.k11111122k.
..kk11222k..
....kkkkk...', 1796000000000);
INSERT OR IGNORE INTO catalog_sprites (name, grid, updated_at) VALUES ('shrimp', '
...kkkkk....
..k12121k...
.k12kkk21k..
.k1k...k2k..
.k1k....kk..
.k21k.......
..k12kkkk...
...k212121k.
....kkkkkk..', 1796000000000);
INSERT OR IGNORE INTO catalog_sprites (name, grid, updated_at) VALUES ('dollop', '
.....kk.....
....k11k....
...k1w11k...
..kk1111kk..
.k11w11111k.
k1111111112k
k1111111222k
.kk2222222k.
...kkkkkk...', 1796000000000);
INSERT OR IGNORE INTO catalog_sprites (name, grid, updated_at) VALUES ('bottle', '
.....kk.....
.....k3k....
....kk3kk...
....k111k...
...k11111k..
...k1w111k..
...k12221k..
...k12221k..
...k1w111k..
...k11112k..
...kkkkkkk..', 1796000000000);
INSERT OR IGNORE INTO catalog_sprites (name, grid, updated_at) VALUES ('seeds', '
.1....2.....
...2....1...
1.....1...2.
..1..2......
.....1..1...
2..1.....2..
......2...1.
.1..2.......', 1796000000000);
INSERT OR IGNORE INTO catalog_sprites (name, grid, updated_at) VALUES ('pat', '
..kkkkkkkk..
.k11111111k.
.k1ww11112k.
.k11111122k.
.kkkkkkkkkk.', 1796000000000);
INSERT OR IGNORE INTO catalog_sprites (name, grid, updated_at) VALUES ('mug', '
..k..k......
...k..k.....
..k..k......
kkkkkkkkk...
k2111112kkk.
kwwwwwwwk.k.
kwwwwwwwk.k.
kwwwwwwWkkk.
kwwwwwWWk...
kwwwwWWWk...
.kkkkkkk....', 1796000000000);
INSERT OR IGNORE INTO catalog_sprites (name, grid, updated_at) VALUES ('can', '
..kkkkkkk...
..k22222k...
.kkkkkkkkk..
.k1w11112k..
.k1w33312k..
.k1w33312k..
.k1w11112k..
.k1w11112k..
.kkkkkkkkk..
..k22222k...
..kkkkkkk...', 1796000000000);
INSERT OR IGNORE INTO catalog_sprites (name, grid, updated_at) VALUES ('wineglass', '
..kkkkkkk...
..k.....k...
..kw1111k...
..k11112k...
...k112k....
....kk......
....kk......
....kk......
..kkkkkk....', 1796000000000);
INSERT OR IGNORE INTO catalog_sprites (name, grid, updated_at) VALUES ('bar', '
kkkkkkkkkkkk
k112k112k11k
k122k122k12k
kkkkkkkkkkkk
k112k112k11k
k122k122k12k
kkkkkkkkkkkk', 1796000000000);
INSERT OR IGNORE INTO catalog_sprites (name, grid, updated_at) VALUES ('cake', '
......kkkk..
....kk3333k.
..kk333333k.
kk11111111k.
k111111111k.
k222222222k.
k111111111k.
kkkkkkkkkkk.', 1796000000000);
INSERT OR IGNORE INTO catalog_sprites (name, grid, updated_at) VALUES ('donut', '
...kkkkkk...
.kk3w33w3kk.
k33w3333333k
k3333kk3w33k
k333k..k333k
k3w3k..k333k
k3333kk3333k
k1333w33331k
.kk111111kk.
...kkkkkk...', 1796000000000);
INSERT OR IGNORE INTO catalog_sprites (name, grid, updated_at) VALUES ('chips', '
..kkkkkkkk..
..k222222k..
.k11111111k.
.k1w333311k.
.k1w333311k.
.k11333311k.
.k11111111k.
.k11111112k.
..k222222k..
..kkkkkkkk..', 1796000000000);
INSERT OR IGNORE INTO catalog_sprites (name, grid, updated_at) VALUES ('cone', '
....kkkk....
..kk1w11kk..
.k1w111112k.
.k11111122k.
.kkkkkkkkkk.
..k323232k..
..k232323k..
...k3232k...
...k2323k...
....k32k....
....kkk.....', 1796000000000);
INSERT OR IGNORE INTO catalog_sprites (name, grid, updated_at) VALUES ('spread', '
..kkkkk....
.k11111kk..
k11w11111k.
k111111112k
.k1111122k.
..kk122kk..
....kk.....', 1796000000000);
INSERT OR IGNORE INTO catalog_sprites (name, grid, updated_at) VALUES ('glass', '
k........k
kw.......k
kkkkkkkkkk
k1w111112k
k1w111112k
k11111112k
k11111122k
k11111122k
.k111122k.
.k111122k.
.kkkkkkkk.', 1796000000000);
INSERT OR IGNORE INTO catalog_sprites (name, grid, updated_at) VALUES ('wing', '
..kkk.......
.k1w1k......
k1112k......
k1122k......
.kk2k...kkk.
.kwk...k1w1k
kwwk..k1112k
.kk...k1122k
.......kk2k.
.......kwk..
......kwwk..
.......kk...', 1796000000000);
INSERT OR IGNORE INTO catalog_sprites (name, grid, updated_at) VALUES ('nuggets', '
.kkkk.......
k1w11k.kkk..
k1112kk1w1k.
.kk22k11112k
..kkkk1122k.
.k1w1kkkkk..
k11112k.....
k11122k.....
.kkkkk......', 1796000000000);
INSERT OR IGNORE INTO catalog_sprites (name, grid, updated_at) VALUES ('tenders', '
.......kkk..
......k1w1k.
.....k1112k.
..kkk1112k..
.k1w1k12k...
k1112kkk....
k1112k......
k112k.......
.kkk........', 1796000000000);
INSERT OR IGNORE INTO catalog_sprites (name, grid, updated_at) VALUES ('roast', '
.kw......wk.
.kwk....kwk.
..k1kkkk1k..
.k1w111112k.
k1w11111112k
k1111111112k
k1111111122k
.k11111222k.
..kkkkkkkk..', 1796000000000);
