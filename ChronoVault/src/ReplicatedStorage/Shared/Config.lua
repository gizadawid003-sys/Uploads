--[[
	CHRONO VAULT — shared configuration
	ModuleScript: ReplicatedStorage > Shared > Config

	Tweak difficulty, penalties and sounds here. Both server and client read this.
]]

local Config = {}

Config.GameName = "CHRONO VAULT"
Config.Tagline = "Fix time. Escape the Clockmaker."

-- If true, a player must escape room N before room N+1 unlocks (saved).
Config.RequireProgression = true

-- Hints: seconds between hints, and seconds added to your final time per hint.
Config.HintCooldown = 25
Config.HintPenalty = 15

-- Nightmare room penalties (seconds taken off the countdown).
Config.WrongChimePenalty = 20
Config.WrongFinalCodePenalty = 10
Config.PendulumDamage = 50

-- Change the version suffix to wipe everyone's progress.
Config.DataStoreName = "ChronoVault_v1"

Config.Rooms = {
	{
		Id = "Study",
		Name = "The Ticking Study",
		Difficulty = "EASY",
		Color = Color3.fromRGB(90, 215, 120),
		Points = 1,
		Blurb = "Three brass hearts are missing from the clock.",
	},
	{
		Id = "Greenhouse",
		Name = "The Frozen Greenhouse",
		Difficulty = "MEDIUM",
		Color = Color3.fromRGB(85, 185, 255),
		Points = 2,
		Blurb = "Count the blooms the frost forgot.",
	},
	{
		Id = "Observatory",
		Name = "The Mirror Observatory",
		Difficulty = "HARD",
		Color = Color3.fromRGB(185, 95, 255),
		Points = 3,
		Blurb = "Align the heavens. Then bend the light.",
	},
	{
		Id = "Heart",
		Name = "The Clockmaker's Heart",
		Difficulty = "NIGHTMARE",
		Color = Color3.fromRGB(255, 75, 55),
		Points = 5,
		TimeLimit = 300, -- seconds before the molten brass takes the room
		Blurb = "5 minutes. Then the brass rises.",
	},
}

-- Built-in Roblox client sounds (always available). Swap in your own
-- "rbxassetid://..." IDs from the Creator Store if you want better audio.
Config.Sounds = {
	Click = "rbxasset://sounds/clickfast.wav",
	Chime = "rbxasset://sounds/electronicpingshort.wav",
	Success = "rbxasset://sounds/electronicpingshort.wav",
	Door = "rbxasset://sounds/button.wav",
	Wrong = "rbxasset://sounds/button.wav",
}

return Config
