CREATE TABLE "campaign_steps" (
	"campaign" text NOT NULL,
	"step" text NOT NULL,
	"device" text NOT NULL,
	"hour" timestamp with time zone NOT NULL,
	"hits" integer DEFAULT 1 NOT NULL,
	CONSTRAINT "campaign_steps_campaign_step_device_hour_pk" PRIMARY KEY("campaign","step","device","hour")
);
