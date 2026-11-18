--[[
	ROOM 2 — THE FROZEN GREENHOUSE (MEDIUM)
	Elias's winter garden, frozen at the instant time broke. Snow falls indoors.

	Stage 1: Four frozen flower beds (Red, Yellow, Blue, Purple) hold a random number
	         of blooms. Enter the counts in RAINBOW order on the Frost Lock keypad.
	Stage 2: A cabinet thaws open. Its scroll describes four colours in riddle-words
	         (random order each round). Turn the heat valves in that order.
]]

local Build = require(script.Parent.Parent:WaitForChild("Build"))

local Greenhouse = {}

Greenhouse.Size = Vector3.new(50, 20, 50)
Greenhouse.Theme = {
	wallColor = Color3.fromRGB(200, 230, 255),
	wallMaterial = Enum.Material.Glass,
	wallTransparency = 0.35,
	floorColor = Color3.fromRGB(235, 242, 250),
	floorMaterial = Enum.Material.Snow,
	ceilingColor = Color3.fromRGB(210, 235, 255),
	ceilingMaterial = Enum.Material.Glass,
	ceilingTransparency = 0.4,
	doorColor = Color3.fromRGB(160, 210, 240),
	doorMaterial = Enum.Material.Ice,
}

local V = Vector3.new
local ICE_BLUE = Color3.fromRGB(150, 210, 255)
local FROST_WHITE = Color3.fromRGB(235, 245, 255)
local PARCHMENT = Color3.fromRGB(240, 228, 196)

local COLORS = {
	Red = Color3.fromRGB(215, 45, 50),
	Yellow = Color3.fromRGB(245, 205, 45),
	Blue = Color3.fromRGB(45, 95, 225),
	Purple = Color3.fromRGB(145, 65, 210),
}
local RAINBOW = { "Red", "Yellow", "Blue", "Purple" }

-- Intentionally NOT in rainbow order around the room.
local BEDS = {
	{ color = "Blue", x = -12, z = -8 },
	{ color = "Yellow", x = 12, z = -12 },
	{ color = "Red", x = 12, z = 6 },
	{ color = "Purple", x = -12, z = 10 },
}

local VALVES = {
	{ color = "Purple", z = -16 },
	{ color = "Red", z = -6 },
	{ color = "Blue", z = 4 },
	{ color = "Yellow", z = 14 },
}

local WORDS = {
	Red = { "blood", "a rose", "embers" },
	Yellow = { "the sun", "a lemon", "gold" },
	Blue = { "the sky", "the deep sea", "sapphire" },
	Purple = { "dusk", "a plum", "violets" },
}

local FLOWER_SLOTS = {
	{ -2, -2 }, { 0, -2 }, { 2, -2 },
	{ -2, 0 }, { 0, 0 }, { 2, 0 },
	{ -2, 2 }, { 0, 2 }, { 2, 2 },
}

local function shuffle(rng, list)
	for i = #list, 2, -1 do
		local j = rng:NextInteger(1, i)
		list[i], list[j] = list[j], list[i]
	end
	return list
end

function Greenhouse.build(ctx)
	local P, at = ctx.part, ctx.at
	local rng = Random.new()

	-- Frame beams so the glass reads as a greenhouse
	for _, x in ipairs({ -25, -15, -5, 5, 15, 25 }) do
		for _, z in ipairs({ -25.2, 25.2 }) do
			if not (z > 0 and math.abs(x) < 4) then
				P({ Name = "Beam", Size = V(0.6, 20, 0.6), Position = at(x, 10, z), Color = FROST_WHITE, Material = Enum.Material.Metal })
			end
		end
	end
	for _, z in ipairs({ -15, -5, 5, 15 }) do
		for _, x in ipairs({ -25.2, 25.2 }) do
			P({ Name = "Beam", Size = V(0.6, 20, 0.6), Position = at(x, 10, z), Color = FROST_WHITE, Material = Enum.Material.Metal })
		end
	end

	-- Indoor snowfall
	local snowCloud = P({ Name = "SnowCloud", Size = V(48, 1, 48), Position = at(0, 19, 0), Transparency = 1, CanCollide = false })
	local snow = Instance.new("ParticleEmitter")
	snow.Texture = "rbxasset://textures/particles/sparkles_main.dds"
	snow.Rate = 40
	snow.Lifetime = NumberRange.new(6, 8)
	snow.Speed = NumberRange.new(2.5, 4)
	snow.EmissionDirection = Enum.NormalId.Bottom
	snow.SpreadAngle = Vector2.new(25, 25)
	snow.Size = NumberSequence.new(0.25)
	snow.Color = ColorSequence.new(Color3.new(1, 1, 1))
	snow.LightEmission = 0.3
	snow.Parent = snowCloud

	local coldLights = {}
	for _, o in ipairs({ { -15, -15 }, { 15, -15 }, { -15, 15 }, { 15, 15 } }) do
		local lamp = P({ Name = "FrostLamp", Shape = Enum.PartType.Ball, Size = V(1.4, 1.4, 1.4), Position = at(o[1], 18.5, o[2]), Color = ICE_BLUE, Material = Enum.Material.Neon })
		table.insert(coldLights, Build.light(lamp, ICE_BLUE, 32, 1.4))
	end

	-- Riddle sign near spawn
	local sign = P({ Name = "RoomSign", Size = V(16, 4, 0.2), Position = at(0, 9, -24.4), Color = Color3.fromRGB(70, 90, 110), Material = Enum.Material.Wood })
	Build.sign(sign, Enum.NormalId.Back, "THE FROZEN GREENHOUSE\nThe blooms remember the order of the rainbow.\nCount them, and the frost will listen.", { color = FROST_WHITE })

	-- Flower beds
	local beds = {}
	local iceDomes = {}
	for _, bed in ipairs(BEDS) do
		local base = at(bed.x, 0, bed.z)
		P({ Name = bed.color .. "Planter", Size = V(7, 2.4, 7), Position = base + V(0, 1.2, 0), Color = Color3.fromRGB(110, 80, 55), Material = Enum.Material.WoodPlanks })
		P({ Name = "Band", Size = V(7.3, 0.7, 7.3), Position = base + V(0, 1.8, 0), Color = COLORS[bed.color], Material = Enum.Material.SmoothPlastic })
		P({ Name = "Soil", Size = V(6.4, 0.2, 6.4), Position = base + V(0, 2.5, 0), Color = Color3.fromRGB(70, 50, 35), Material = Enum.Material.Ground })
		local dome = P({ Name = "IceDome", Size = V(7, 4.4, 7), Position = base + V(0, 4.6, 0), Color = ICE_BLUE, Material = Enum.Material.Ice, Transparency = 0.55 })
		table.insert(iceDomes, dome)
		local folder = Instance.new("Folder")
		folder.Name = bed.color .. "Flowers"
		folder.Parent = ctx.model
		beds[bed.color] = { base = base, folder = folder, count = 0 }
	end

	-- Frost Lock terminal
	local terminal = P({ Name = "FrostLock", Size = V(3, 4, 2), Position = at(0, 2, 6), Color = Color3.fromRGB(120, 130, 145), Material = Enum.Material.DiamondPlate })
	local screen = P({ Name = "Screen", Size = V(2.4, 1.6, 0.1), Position = at(0, 3.6, 4.95), Color = Color3.fromRGB(80, 200, 255), Material = Enum.Material.Neon })
	local screenText = Build.sign(screen, Enum.NormalId.Front, "FROST LOCK\n_ _ _ _", { color = Color3.fromRGB(10, 30, 50), font = Enum.Font.Code })

	-- Cabinet (west wall) with the scroll
	P({ Name = "Cabinet", Size = V(2, 6, 5), Position = at(-23.5, 3, -16), Color = FROST_WHITE, Material = Enum.Material.Metal })
	local cabinetDoor = P({ Name = "CabinetDoor", Size = V(0.3, 5.6, 4.6), Position = at(-22.35, 3, -16), Color = ICE_BLUE, Material = Enum.Material.Ice, Transparency = 0.15 })
	Build.sign(cabinetDoor, Enum.NormalId.Right, "FROZEN\nSHUT", { color = Color3.fromRGB(40, 80, 120) })
	local scroll = P({ Name = "Scroll", Size = V(0.3, 2, 1.4), Position = at(-22.8, 3, -16), Color = PARCHMENT, Material = Enum.Material.SmoothPlastic })
	local scrollText = ""
	local scrollPrompt = ctx.prompt(scroll, "Read", "Thawed Scroll", function(player)
		ctx.notifyPlayer(player, scrollText, PARCHMENT, 14)
	end, { distance = 8 })

	-- Heat valves (east wall)
	local valves = {}
	local stage, progress = 1, 0
	local code = "0000"
	local order = {}

	local function setStageScreen()
		if stage == 1 then
			screen.Color = Color3.fromRGB(80, 200, 255)
			screenText.Text = "FROST LOCK\n_ _ _ _"
		else
			screen.Color = Color3.fromRGB(90, 255, 140)
			screenText.Text = "FROST LOCK\nOPEN"
		end
	end

	for _, valve in ipairs(VALVES) do
		local color = COLORS[valve.color]
		local center = at(23.2, 4, valve.z)
		P({ Name = "Pipe", Size = V(1.2, 20, 1.2), Position = at(24.2, 10, valve.z), Color = Color3.fromRGB(140, 150, 160), Material = Enum.Material.Metal })
		P({ Name = "PipeBand", Size = V(1.5, 0.8, 1.5), Position = at(24.2, 7, valve.z), Color = color, Material = Enum.Material.SmoothPlastic })
		P({ Name = "ValveStem", Size = V(1.4, 0.5, 0.5), Position = at(23.6, 4, valve.z), Color = Color3.fromRGB(90, 90, 100), Material = Enum.Material.Metal })
		local wheel = {
			P({ Name = "ValveWheel", Shape = Enum.PartType.Cylinder, Size = V(0.4, 3.2, 3.2), Position = center, Color = color, Material = Enum.Material.Metal }),
			P({ Name = "Spoke", Size = V(0.5, 2.8, 0.4), Position = center, Color = Color3.fromRGB(40, 40, 45), Material = Enum.Material.Metal }),
			P({ Name = "Spoke", Size = V(0.5, 0.4, 2.8), Position = center, Color = Color3.fromRGB(40, 40, 45), Material = Enum.Material.Metal }),
		}
		local entry = { color = valve.color, wheel = wheel }
		ctx.prompt(wheel[1], "Turn", valve.color .. " Valve", function(player)
			if stage == 1 then
				ctx.notifyPlayer(player, "The valve is frozen solid. Something else must thaw first.", ICE_BLUE)
				return
			end
			if stage > 2 then
				return
			end
			for _, part in ipairs(wheel) do
				Build.tween(part, 0.4, { CFrame = part.CFrame * CFrame.Angles(math.rad(90), 0, 0) })
			end
			if order[progress + 1] == entry.color then
				progress += 1
				ctx.sound(wheel[1], "Click", 1 + progress * 0.1)
				local steam = Instance.new("Smoke")
				steam.Color = Color3.new(1, 1, 1)
				steam.Size = 2
				steam.RiseVelocity = 4
				steam.Opacity = 0.25
				steam.Parent = wheel[1]
				game:GetService("Debris"):AddItem(steam, 2)
				if progress >= #order then
					stage = 3
					ctx.notify("Steam floods the pipes. The ice cracks and melts away!", Color3.fromRGB(255, 200, 120), 6)
					snow.Rate = 0
					for _, dome in ipairs(iceDomes) do
						Build.tween(dome, 2, { Transparency = 1 })
						dome.CanCollide = false
					end
					for _, l in ipairs(coldLights) do
						l.Color = Color3.fromRGB(255, 200, 140)
					end
					ctx.solve()
				else
					ctx.notify(("Steam hisses through the %s pipe... (%d/4)"):format(entry.color, progress), COLORS[entry.color])
				end
			else
				progress = 0
				ctx.sound(wheel[1], "Wrong", 0.6)
				ctx.notify("The pipes groan and refreeze. Valve sequence reset!", ICE_BLUE)
			end
		end, { distance = 8 })
		table.insert(valves, entry)
	end

	ctx.prompt(terminal, "Use keypad", "Frost Lock", function(player)
		if stage ~= 1 then
			ctx.notifyPlayer(player, "The Frost Lock is already open.", ICE_BLUE)
			return
		end
		ctx.openKeypad(player, "FROST LOCK", 4)
	end, { distance = 8 })

	local function spawnFlowers(color, count)
		local bed = beds[color]
		bed.folder:ClearAllChildren()
		bed.count = count
		local slots = shuffle(rng, table.clone(FLOWER_SLOTS))
		for i = 1, count do
			local o = slots[i]
			local pos = bed.base + V(o[1], 0, o[2])
			Build.part({ Name = "Stem", Parent = bed.folder, Size = V(0.25, 1.6, 0.25), Position = pos + V(0, 3.4, 0), Color = Color3.fromRGB(60, 130, 70), Material = Enum.Material.SmoothPlastic })
			Build.part({ Name = "Leaf", Parent = bed.folder, Size = V(0.7, 0.1, 0.35), CFrame = CFrame.new(pos + V(0.3, 3.1, 0)) * CFrame.Angles(0, 0, math.rad(25)), Color = Color3.fromRGB(70, 150, 80), Material = Enum.Material.SmoothPlastic })
			Build.part({ Name = "Bloom", Parent = bed.folder, Shape = Enum.PartType.Ball, Size = V(1.1, 1.1, 1.1), Position = pos + V(0, 4.3, 0), Color = COLORS[color], Material = Enum.Material.SmoothPlastic })
		end
	end

	local impl = {}
	impl.hints = {
		[1] = {
			"There are four frozen flower beds, each with a different coloured band.",
			"Count the blooms in each bed. The sign near the start mentions the rainbow.",
			"Rainbow order is Red, Yellow, Blue, Purple. Type the four counts in that order on the Frost Lock.",
		},
		[2] = {
			"A cabinet on the west wall has thawed. Read the scroll inside.",
			"Each riddle-word is a colour: blood/rose/embers = Red, sun/lemon/gold = Yellow, sky/sea/sapphire = Blue, dusk/plum/violets = Purple.",
			"Turn the valves on the east wall in the scroll's order. One wrong valve resets the whole sequence.",
		},
	}

	function impl.getStage()
		return stage
	end

	function impl.onCode(player, entered)
		if stage ~= 1 then
			return
		end
		if entered == code then
			stage = 2
			progress = 0
			ctx.closeKeypads()
			setStageScreen()
			ctx.sound(terminal, "Success")
			Build.tween(cabinetDoor, 1.5, { Transparency = 1 })
			cabinetDoor.CanCollide = false
			cabinetDoor:FindFirstChild("Sign").Enabled = false
			scrollPrompt.Enabled = true
			ctx.notify(("%s cracked the Frost Lock! Something thawed on the west wall..."):format(player.DisplayName), ICE_BLUE, 6)
		else
			ctx.sound(terminal, "Wrong", 0.6)
			ctx.notifyPlayer(player, "WRONG CODE. The ice creaks.", Color3.fromRGB(255, 120, 120))
		end
	end

	function impl.reset()
		stage, progress = 1, 0
		local digits = {}
		for _, color in ipairs(RAINBOW) do
			local n = rng:NextInteger(1, 9)
			spawnFlowers(color, n)
			table.insert(digits, tostring(n))
		end
		code = table.concat(digits)

		order = shuffle(rng, table.clone(RAINBOW))
		local w = {}
		for i, color in ipairs(order) do
			local list = WORDS[color]
			w[i] = list[rng:NextInteger(1, #list)]
		end
		scrollText = ('A thawed scroll:\n"The thaw remembers its order.\nFirst %s, then %s,\nthen %s, and last of all %s."'):format(w[1], w[2], w[3], w[4])

		cabinetDoor.Transparency = 0.15
		cabinetDoor.CanCollide = true
		cabinetDoor:FindFirstChild("Sign").Enabled = true
		scrollPrompt.Enabled = false
		for _, dome in ipairs(iceDomes) do
			dome.Transparency = 0.55
			dome.CanCollide = true
		end
		for _, l in ipairs(coldLights) do
			l.Color = ICE_BLUE
		end
		snow.Rate = 40
		setStageScreen()
	end

	return impl
end

return Greenhouse
