--liquibase formatted sql

--changeset magic-arena-ev:002-seed-exchange-rates
INSERT INTO exchange_rate (from_currency, to_currency, rate) VALUES ('EURO', 'GEMS', 194);
INSERT INTO exchange_rate (from_currency, to_currency, rate) VALUES ('DOLLAR', 'EURO', 0.85);
INSERT INTO exchange_rate (from_currency, to_currency, rate) VALUES ('DOLLAR', 'GEMS', 165);

--changeset magic-arena-ev:002-seed-premier-draft
INSERT INTO magic_event (name, max_wins, max_losses, entry_fee_amount, entry_fee_currency) VALUES ('Premier Draft', 7, 3, 1500, 'GEMS');
INSERT INTO prize (event_id, wins, type, amount, currency) VALUES ((SELECT id FROM magic_event WHERE name = 'Premier Draft'), 0, 'CASH', 50, 'GEMS');
INSERT INTO prize (event_id, wins, type, amount, currency) VALUES ((SELECT id FROM magic_event WHERE name = 'Premier Draft'), 1, 'CASH', 100, 'GEMS');
INSERT INTO prize (event_id, wins, type, amount, currency) VALUES ((SELECT id FROM magic_event WHERE name = 'Premier Draft'), 2, 'CASH', 250, 'GEMS');
INSERT INTO prize (event_id, wins, type, amount, currency) VALUES ((SELECT id FROM magic_event WHERE name = 'Premier Draft'), 3, 'CASH', 1000, 'GEMS');
INSERT INTO prize (event_id, wins, type, amount, currency) VALUES ((SELECT id FROM magic_event WHERE name = 'Premier Draft'), 4, 'CASH', 1400, 'GEMS');
INSERT INTO prize (event_id, wins, type, amount, currency) VALUES ((SELECT id FROM magic_event WHERE name = 'Premier Draft'), 5, 'CASH', 1600, 'GEMS');
INSERT INTO prize (event_id, wins, type, amount, currency) VALUES ((SELECT id FROM magic_event WHERE name = 'Premier Draft'), 6, 'CASH', 1800, 'GEMS');
INSERT INTO prize (event_id, wins, type, amount, currency) VALUES ((SELECT id FROM magic_event WHERE name = 'Premier Draft'), 7, 'CASH', 2200, 'GEMS');

--changeset magic-arena-ev:002-seed-pioneer-event
INSERT INTO magic_event (name, max_wins, max_losses, entry_fee_amount, entry_fee_currency) VALUES ('Pioneer Event', 7, 3, 375, 'GEMS');
INSERT INTO prize (event_id, wins, type, amount, currency) VALUES ((SELECT id FROM magic_event WHERE name = 'Pioneer Event'), 0, 'CASH', 25, 'GEMS');
INSERT INTO prize (event_id, wins, type, amount, currency) VALUES ((SELECT id FROM magic_event WHERE name = 'Pioneer Event'), 1, 'CASH', 50, 'GEMS');
INSERT INTO prize (event_id, wins, type, amount, currency) VALUES ((SELECT id FROM magic_event WHERE name = 'Pioneer Event'), 2, 'CASH', 75, 'GEMS');
INSERT INTO prize (event_id, wins, type, amount, currency) VALUES ((SELECT id FROM magic_event WHERE name = 'Pioneer Event'), 3, 'CASH', 200, 'GEMS');
INSERT INTO prize (event_id, wins, type, amount, currency) VALUES ((SELECT id FROM magic_event WHERE name = 'Pioneer Event'), 4, 'CASH', 300, 'GEMS');
INSERT INTO prize (event_id, wins, type, amount, currency) VALUES ((SELECT id FROM magic_event WHERE name = 'Pioneer Event'), 5, 'CASH', 400, 'GEMS');
INSERT INTO prize (event_id, wins, type, amount, currency) VALUES ((SELECT id FROM magic_event WHERE name = 'Pioneer Event'), 6, 'CASH', 450, 'GEMS');
INSERT INTO prize (event_id, wins, type, amount, currency) VALUES ((SELECT id FROM magic_event WHERE name = 'Pioneer Event'), 7, 'CASH', 500, 'GEMS');

--changeset magic-arena-ev:002-seed-secrets-of-strixhaven-arena-direct
INSERT INTO magic_event (name, max_wins, max_losses, entry_fee_amount, entry_fee_currency) VALUES ('Secrets of Strixhaven Arena Direct', 7, 2, 6000, 'GEMS');
INSERT INTO prize (event_id, wins, type, amount, currency) VALUES ((SELECT id FROM magic_event WHERE name = 'Secrets of Strixhaven Arena Direct'), 3, 'CASH', 2700, 'GEMS');
INSERT INTO prize (event_id, wins, type, amount, currency) VALUES ((SELECT id FROM magic_event WHERE name = 'Secrets of Strixhaven Arena Direct'), 4, 'CASH', 5400, 'GEMS');
INSERT INTO prize (event_id, wins, type, amount, currency) VALUES ((SELECT id FROM magic_event WHERE name = 'Secrets of Strixhaven Arena Direct'), 5, 'CASH', 8100, 'GEMS');
INSERT INTO prize (event_id, wins, type, amount, currency) VALUES ((SELECT id FROM magic_event WHERE name = 'Secrets of Strixhaven Arena Direct'), 6, 'CASH', 10800, 'GEMS');
INSERT INTO prize (event_id, wins, type, amount, currency) VALUES ((SELECT id FROM magic_event WHERE name = 'Secrets of Strixhaven Arena Direct'), 7, 'CASH', 320, 'EURO');

--changeset magic-arena-ev:002-seed-limited-championship
INSERT INTO magic_event (name, max_wins, max_losses, entry_fee_amount, entry_fee_currency) VALUES ('Limited Championship Day 2', 6, 2, 0, 'GEMS');
INSERT INTO prize (event_id, wins, type, amount, currency) VALUES ((SELECT id FROM magic_event WHERE name = 'Limited Championship Day 2'), 1, 'CASH', 6500, 'GEMS');
INSERT INTO prize (event_id, wins, type, amount, currency) VALUES ((SELECT id FROM magic_event WHERE name = 'Limited Championship Day 2'), 2, 'CASH', 7500, 'GEMS');
INSERT INTO prize (event_id, wins, type, amount, currency) VALUES ((SELECT id FROM magic_event WHERE name = 'Limited Championship Day 2'), 3, 'CASH', 8500, 'GEMS');
INSERT INTO prize (event_id, wins, type, amount, currency) VALUES ((SELECT id FROM magic_event WHERE name = 'Limited Championship Day 2'), 4, 'CASH', 10000, 'GEMS');
INSERT INTO prize (event_id, wins, type, amount, currency) VALUES ((SELECT id FROM magic_event WHERE name = 'Limited Championship Day 2'), 5, 'CASH', 1000, 'DOLLAR');
INSERT INTO prize (event_id, wins, type, amount, currency) VALUES ((SELECT id FROM magic_event WHERE name = 'Limited Championship Day 2'), 6, 'CASH', 2000, 'DOLLAR');
INSERT INTO magic_event (name, max_wins, max_losses, entry_fee_amount, entry_fee_currency) VALUES ('Limited Championship', 7, 2, 5000, 'GEMS');
INSERT INTO prize (event_id, wins, type, amount, currency) VALUES ((SELECT id FROM magic_event WHERE name = 'Limited Championship'), 4, 'CASH', 1000, 'GEMS');
INSERT INTO prize (event_id, wins, type, amount, currency) VALUES ((SELECT id FROM magic_event WHERE name = 'Limited Championship'), 5, 'CASH', 2500, 'GEMS');
INSERT INTO prize (event_id, wins, type, amount, currency) VALUES ((SELECT id FROM magic_event WHERE name = 'Limited Championship'), 6, 'CASH', 5000, 'GEMS');
INSERT INTO prize (event_id, wins, type, amount, currency) VALUES ((SELECT id FROM magic_event WHERE name = 'Limited Championship'), 7, 'CASH', 5500, 'GEMS');
INSERT INTO prize (event_id, wins, type, prize_event_id) VALUES ((SELECT id FROM magic_event WHERE name = 'Limited Championship'), 7, 'EVENT_ENTRY', (SELECT id FROM magic_event WHERE name = 'Limited Championship Day 2'));
