CREATE TABLE `preferences` (
	`id` integer PRIMARY KEY NOT NULL,
	`unit` text DEFAULT 'kg' NOT NULL,
	`theme_mode` text DEFAULT 'system' NOT NULL
);
--> statement-breakpoint
ALTER TABLE `sessions` ADD `unit` text DEFAULT 'kg' NOT NULL;