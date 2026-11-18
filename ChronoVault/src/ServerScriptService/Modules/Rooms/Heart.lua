--[[
	ROOM 4 — THE CLOCKMAKER'S HEART (NIGHTMARE)
	The engine room at the centre of the vault. Giant gears grind on the walls,
	a bladed pendulum sweeps the entrance, and molten brass rises from the floor.
	You have 5 minutes (wrong answers take time OFF the clock).

	Stage 1: LIGHTS OUT. A 4x4 floor of tiles. Toggling a tile flips it AND its
	         4 neighbours. Light every tile.
	Stage 2: THE CHIME. Four bells descend. Listen to the Heart's 6-note sequence
	         and ring it back. Wrong bell = -20s.
	Stage 3: THE FINAL HOUR. A memorial plaque says when Elias's heart stopped,
	         in words. Enter it in 24-hour time on the console. Wrong = -10s.
]]

local Players = game:GetService("Players")
local RunService = game:GetService("RunService")
local Build = require(script.Parent.Parent:WaitForChild("Build"))

local Heart = {}

Heart.Size = Vector3.new(60, 30, 60)
Heart.Theme = {
	wallColor = Color3.fromRGB(85, 58, 32),
	wallMaterial = Enum.Material.DiamondPlate,
	floorColor = Color3.fromRGB(58, 40, 26),
	floorMaterial = Enum.Material.CorrodedMetal,
	ceilingColor = Color3.fromRGB(30, 22, 16),
	ceilingMaterial = Enum.Material.Metal,
	doorColor = Color3.fromRGB(170, 120, 50),
	doorMaterial = Enum.Material.Metal,
}

local V = Vector3.new
local FLAT = CFrame.Angles(0, 0, math.rad(90))
local BRASS = Color3.fromRGB(205, 150, 60)
local GOLD = Color3.fromRGB(255, 190, 60)
local DIM = Color3.fromRGB(50, 35, 25)
local RED = Color3.fromRGB(255, 70, 50)

local GRID = 4
local CELL = 5
local SEQ_LENGTH = 6

local BELLS = {
	{ name = "Crimson", color = Color3.fromRGB(200, 30, 40), x = -13.5 },
	{ name = "Emerald", color = Color3.fromRGB(40, 170, 90), x = -4.5 },
	{ name = "Sapphire", color = Color3.fromRGB(40, 90, 220), x = 4.5 },
	{ name = "Amber", color = Color3.fromRGB(240, 160, 30), x = 13.5 },
}
local BELL_Z = 20
local BELL_UP, BELL_DOWN = 24, 9

local HOUR_WORDS = { "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve" }
local DEATH_HOURS = { 6, 7, 8, 9, 10, 11, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22 }

local function periodFor(hour24)
	if hour24 < 12 then
		return "in the morning"
	elseif hour24 < 17 then
		return "in the afternoon"
	elseif hour24 < 21 then
		return "in the evening"
	end
	return "at night"
end

local function word12(hour24)
	local h = hour24 % 12
	if h == 0 then
		h = 12
	end
	return HOUR_WORDS[h]
end

-- Returns the phrase on the plaque and the 4-digit answer.
local function makeDeathTime(rng)
	local hour = DEATH_HOURS[rng:NextInteger(1, #DEATH_HOURS)]
	local minute = ({ 0, 15, 30, 45 })[rng:NextInteger(1, 4)]
	if minute == 45 and hour == 11 then
		minute = 30 -- avoid "quarter to twelve in the morning" confusion
	end
	local phrase
	if minute == 0 then
		phrase = ("%s o'clock %s"):format(word12(hour), periodFor(hour))
	elseif minute == 15 then
		phrase = ("a quarter past %s %s"):format(word12(hour), periodFor(hour))
	elseif minute == 30 then
		phrase = ("half past %s %s"):format(word12(hour), periodFor(hour))
	else
		phrase = ("a quarter to %s %s"):format(word12(hour + 1), periodFor(hour))
	end
	return phrase, string.format("%02d%02d", hour, minute)
end

function Heart.build(ctx)
	local P, at = ctx.part, ctx.at
	local Config = ctx.config
	local rng = Random.new()

	local stage = 1
	local running = true -- gears + pendulum
	local finalCode = "0000"

	-- Room sign
	local sign = P({ Name = "RoomSign", Size = V(20, 3.5, 0.2), Position = at(0, 14, -29.4), Color = Color3.fromRGB(30, 20, 14), Material = Enum.Material.Metal })
	Build.sign(sign, Enum.NormalId.Back, "THE CLOCKMAKER'S HEART\nWhen the brass reaches your head, time is up.", { color = GOLD, font = Enum.Font.Antique })

	-- Flickering furnace lights
	local flicker = {}
	for _, o in ipairs({ { -25, -25 }, { 25, -25 }, { -25, 25 }, { 25, 25 }, { 0, 0 } }) do
		local orb = P({ Name = "FurnaceGlow", Shape = Enum.PartType.Ball, Size = V(1.5, 1.5, 1.5), Position = at(o[1], 27, o[2]), Color = Color3.fromRGB(255, 110, 40), Material = Enum.Material.Neon })
		table.insert(flicker, Build.light(orb, Color3.fromRGB(255, 110, 50), 40, 1.3))
	end

	-- Wall gears
	local wallGears = {}
	local GEARS = {
		{ x = -29.2, y = 12, z = -12, r = 7, teeth = 18, speed = 1 },
		{ x = -29.2, y = 21.5, z = 3, r = 5, teeth = 13, speed = -1.4 },
		{ x = -29.2, y = 9, z = 14, r = 6, teeth = 15, speed = 1.17 },
		{ x = 29.2, y = 20, z = -14, r = 7, teeth = 18, speed = -1 },
		{ x = 29.2, y = 20, z = 14, r = 6, teeth = 15, speed = 1.17 },
	}
	for _, g in ipairs(GEARS) do
		local gear = Build.gear(ctx.model, CFrame.new(at(g.x, g.y, g.z)), g.r, 1, g.teeth, BRASS, Enum.Material.Metal)
		table.insert(wallGears, { gear = gear, speed = g.speed })
	end

	-- Pendulum (sweeps across the entrance)
	local L = 24
	local pivotCF = CFrame.new(at(0, 29, -14))
	P({ Name = "PendulumMount", Size = V(4, 1, 4), Position = at(0, 29.5, -14), Color = BRASS, Material = Enum.Material.Metal })
	local rod = P({ Name = "PendulumRod", Size = V(0.6, L, 0.6), CFrame = pivotCF, Color = Color3.fromRGB(60, 50, 40), Material = Enum.Material.Metal, CanCollide = false })
	local bob = P({ Name = "PendulumBlade", Shape = Enum.PartType.Cylinder, Size = V(1.5, 6, 6), CFrame = pivotCF, Color = BRASS, Material = Enum.Material.Metal, CanCollide = false })
	local swingT = 0

	-- Molten brass
	local MOLTEN_START = { Size = V(62, 1, 62), CFrame = CFrame.new(at(0, -1, 0)) }
	local molten = P({
		Name = "MoltenBrass",
		Size = MOLTEN_START.Size,
		CFrame = MOLTEN_START.CFrame,
		Color = Color3.fromRGB(255, 125, 25),
		Material = Enum.Material.Neon,
		Transparency = 0.3,
		CanCollide = false,
		CanTouch = false,
		CastShadow = false,
	})
	local moltenTween

	-- Stage 1: Lights Out
	local tiles = {}
	local tilePrompts = {}
	local function setTile(t, lit)
		t.lit = lit
		t.part.Material = lit and Enum.Material.Neon or Enum.Material.SmoothPlastic
		t.part.Color = lit and GOLD or DIM
	end
	local function press(c, r)
		for _, d in ipairs({ { 0, 0 }, { 1, 0 }, { -1, 0 }, { 0, 1 }, { 0, -1 } }) do
			local col = tiles[c + d[1]]
			local t = col and col[r + d[2]]
			if t then
				setTile(t, not t.lit)
			end
		end
	end
	local function allLit()
		for c = 1, GRID do
			for r = 1, GRID do
				if not tiles[c][r].lit then
					return false
				end
			end
		end
		return true
	end

	P({ Name = "GridFrame", Size = V(GRID * CELL + 1.5, 0.3, GRID * CELL + 1.5), Position = at(0, 0.15, 2), Color = BRASS, Material = Enum.Material.Metal })

	-- Stage 2: Bells
	local bells = {}
	local sequence, progress, playing = {}, 0, false
	local function bellCFrames(b, y)
		return {
			CFrame.new(at(b.x, y, BELL_Z)) * FLAT, -- body
			CFrame.new(at(b.x, y + 2, BELL_Z)), -- dome
			CFrame.new(at(b.x, y - 2, BELL_Z)) * FLAT, -- lip
		}
	end
	local function ropeFor(y)
		local top, bottom = 30, y + 4.2
		return V(0.3, top - bottom, 0.3), (top + bottom) / 2
	end
	local function setBellHeight(bell, y, animate)
		local cfs = bellCFrames(bell.def, y)
		local ropeSize, ropeY = ropeFor(y)
		local ropeCF = CFrame.new(at(bell.def.x, ropeY, BELL_Z))
		for i, part in ipairs(bell.parts) do
			if animate then
				Build.tween(part, 2.5, { CFrame = cfs[i] }, Enum.EasingStyle.Bounce)
			else
				part.CFrame = cfs[i]
			end
		end
		if animate then
			Build.tween(bell.rope, 2.5, { Size = ropeSize, CFrame = ropeCF }, Enum.EasingStyle.Bounce)
		else
			bell.rope.Size = ropeSize
			bell.rope.CFrame = ropeCF
		end
	end
	local function flash(i)
		local bell = bells[i]
		for _, part in ipairs(bell.parts) do
			part.Material = Enum.Material.Neon
		end
		bell.light.Enabled = true
		ctx.sound(bell.parts[1], "Chime", 0.7 + i * 0.2, 0.8)
		task.delay(0.45, function()
			for _, part in ipairs(bell.parts) do
				part.Material = Enum.Material.Metal
			end
			bell.light.Enabled = false
		end)
	end

	-- Stage 3: plaque + console
	P({ Name = "PlaqueFrame", Size = V(0.4, 7, 11), Position = at(29.7, 8, 0), Color = BRASS, Material = Enum.Material.Metal })
	local plaque = P({ Name = "Plaque", Size = V(0.3, 6.2, 10.2), Position = at(29.4, 8, 0), Color = Color3.fromRGB(30, 22, 18), Material = Enum.Material.Wood })
	local plaqueText = Build.sign(plaque, Enum.NormalId.Left, "", { color = Color3.fromRGB(235, 215, 170), pps = 35 })
	local plaqueCandle = P({ Name = "Candle", Size = V(0.5, 1.2, 0.5), Position = at(28.5, 4.4, 5.8), Color = Color3.fromRGB(255, 220, 150), Material = Enum.Material.Neon })
	Build.light(plaqueCandle, Color3.fromRGB(255, 200, 130), 14, 1.5)

	local console = P({ Name = "FinalConsole", Size = V(3, 4, 2), Position = at(8, 2, 25), Color = Color3.fromRGB(80, 60, 40), Material = Enum.Material.DiamondPlate })
	local consoleScreen = P({ Name = "Screen", Size = V(2.4, 1.6, 0.1), Position = at(8, 3.6, 23.95), Color = Color3.fromRGB(30, 20, 15), Material = Enum.Material.SmoothPlastic })
	local consoleText = Build.sign(consoleScreen, Enum.NormalId.Front, "", { color = Color3.fromRGB(20, 10, 5), font = Enum.Font.Code })
	local function setConsole(on)
		consoleScreen.Material = on and Enum.Material.Neon or Enum.Material.SmoothPlastic
		consoleScreen.Color = on and Color3.fromRGB(255, 170, 60) or Color3.fromRGB(30, 20, 15)
		consoleText.Text = on and "THE FINAL HOUR\n_ _ : _ _" or ""
	end

	local function lowerBells()
		for _, bell in ipairs(bells) do
			setBellHeight(bell, BELL_DOWN, true)
		end
	end

	-- Build tiles
	for c = 1, GRID do
		tiles[c] = {}
		for r = 1, GRID do
			local pos = at((c - (GRID + 1) / 2) * CELL, 0.5, 2 + (r - (GRID + 1) / 2) * CELL)
			local t = { lit = true }
			t.part = P({ Name = "LightTile", Size = V(CELL - 0.4, 0.4, CELL - 0.4), Position = pos, Color = GOLD, Material = Enum.Material.Neon })
			tiles[c][r] = t
			local pp = ctx.prompt(t.part, "Toggle", "Floor Tile", function()
				if stage ~= 1 then
					return
				end
				press(c, r)
				ctx.sound(t.part, "Click", 1.2)
				if allLit() then
					stage = 2
					for _, prompt in ipairs(tilePrompts) do
						prompt.Enabled = false
					end
					lowerBells()
					ctx.sound(t.part, "Success", 0.6)
					ctx.notify("The floor blazes gold! Four bells descend from the dark...", GOLD, 6)
				end
			end, { distance = 4.5 })
			table.insert(tilePrompts, pp)
		end
	end

	-- Build bells
	for i, def in ipairs(BELLS) do
		local cfs = bellCFrames(def, BELL_UP)
		local bell = { def = def }
		bell.parts = {
			P({ Name = def.name .. "Bell", Shape = Enum.PartType.Cylinder, Size = V(4, 4.4, 4.4), CFrame = cfs[1], Color = def.color, Material = Enum.Material.Metal }),
			P({ Name = "BellDome", Shape = Enum.PartType.Ball, Size = V(4.4, 4.4, 4.4), CFrame = cfs[2], Color = def.color, Material = Enum.Material.Metal }),
			P({ Name = "BellLip", Shape = Enum.PartType.Cylinder, Size = V(0.5, 5.4, 5.4), CFrame = cfs[3], Color = def.color, Material = Enum.Material.Metal }),
		}
		bell.rope = P({ Name = "BellRope", Size = V(0.3, 1, 0.3), Color = Color3.fromRGB(90, 70, 50), Material = Enum.Material.Fabric, CanCollide = false })
		bell.light = Build.light(bell.parts[1], def.color, 24, 4)
		bell.light.Enabled = false
		bells[i] = bell
		setBellHeight(bell, BELL_UP, false)

		ctx.prompt(bell.parts[1], "Ring", def.name .. " Bell", function()
			if stage ~= 2 or playing then
				return
			end
			flash(i)
			if sequence[progress + 1] == i then
				progress += 1
				if progress >= #sequence then
					stage = 3
					setConsole(true)
					ctx.sound(console, "Success", 0.8)
					ctx.notify("The Heart's chime is complete. A console by the door flickers to life...", GOLD, 6)
				end
			else
				progress = 0
				ctx.addTime(-Config.WrongChimePenalty)
				ctx.notify(("WRONG CHIME! The Heart lurches forward. -%ds. Listen again."):format(Config.WrongChimePenalty), RED, 5)
			end
		end, { distance = 12 })
	end

	-- Chime pedestal
	local pedestal = P({ Name = "HeartPedestal", Size = V(3, 3.5, 3), Position = at(0, 1.75, 15.5), Color = BRASS, Material = Enum.Material.Metal })
	local heartGem = P({ Name = "HeartGem", Shape = Enum.PartType.Ball, Size = V(2, 2, 2), Position = at(0, 4.5, 15.5), Color = RED, Material = Enum.Material.Neon })
	local heartLight = Build.light(heartGem, RED, 16, 2)
	ctx.prompt(pedestal, "Listen", "The Heart", function(player)
		if stage == 1 then
			ctx.notifyPlayer(player, "The Heart is silent. Something on the floor must wake it first.", Color3.fromRGB(220, 220, 220))
			return
		end
		if stage ~= 2 or playing then
			return
		end
		playing = true
		progress = 0
		ctx.notify("Listen closely...", GOLD, 3)
		task.spawn(function()
			task.wait(1)
			for _, b in ipairs(sequence) do
				if stage ~= 2 then
					break
				end
				flash(b)
				task.wait(0.85)
			end
			playing = false
			if stage == 2 then
				ctx.notify("Your turn. Ring the bells in the same order.", GOLD, 4)
			end
		end)
	end, { distance = 8 })

	ctx.prompt(console, "Enter time", "Final Console", function(player)
		if stage < 3 then
			ctx.notifyPlayer(player, "The console is dead. The Heart isn't ready yet.", Color3.fromRGB(220, 220, 220))
			return
		end
		if stage > 3 then
			return
		end
		ctx.openKeypad(player, "THE FINAL HOUR (24h)", 4)
	end, { distance = 8 })

	-- Animation
	RunService.Heartbeat:Connect(function(dt)
		local t = os.clock()
		heartLight.Brightness = 1.5 + math.max(0, math.sin(t * 6)) * 2.5 -- heartbeat pulse
		if not running then
			return
		end
		swingT += dt
		for _, g in ipairs(wallGears) do
			g.gear.setAngle(swingT * 0.5 * g.speed)
		end
		local theta = math.rad(55) * math.sin(swingT * math.pi * 2 / 3.4)
		local rot = pivotCF * CFrame.Angles(0, 0, theta)
		rod.CFrame = rot * CFrame.new(0, -L / 2, 0)
		bob.CFrame = rot * CFrame.new(0, -L, 0) * CFrame.Angles(0, math.rad(90), 0)
	end)

	task.spawn(function()
		while true do
			task.wait(0.12)
			for _, l in ipairs(flicker) do
				l.Brightness = rng:NextNumber(0.9, 1.6)
			end
		end
	end)

	-- Pendulum damage
	task.spawn(function()
		local params = OverlapParams.new()
		params.FilterType = Enum.RaycastFilterType.Exclude
		params.FilterDescendantsInstances = { ctx.model }
		local lastHit = setmetatable({}, { __mode = "k" })
		while true do
			task.wait(0.1)
			if running then
				local seen = {}
				for _, part in ipairs(workspace:GetPartsInPart(bob, params)) do
					local char = part:FindFirstAncestorOfClass("Model")
					local hum = char and char:FindFirstChildOfClass("Humanoid")
					if hum and hum.Health > 0 and not seen[hum] then
						seen[hum] = true
						local t = os.clock()
						if not lastHit[hum] or t - lastHit[hum] > 1.2 then
							lastHit[hum] = t
							hum:TakeDamage(Config.PendulumDamage)
							local player = Players:GetPlayerFromCharacter(char)
							if player then
								ctx.notifyPlayer(player, "💥 The pendulum slices into you!", RED, 2)
							end
						end
					end
				end
			end
		end
	end)

	local impl = {}
	impl.hints = {
		[1] = {
			"Each floor tile flips itself AND the tiles above, below, left and right of it. Light them all.",
			"Work row by row: for every dark tile in a row, toggle the tile directly in front of it (next row). The last row is what's left to fix.",
			"Only a few tiles were scrambled. If a move made things worse, toggling the same tile again undoes it exactly.",
		},
		[2] = {
			"Press the red Heart pedestal to hear the chime sequence.",
			"Ring the bells in exactly the order they flashed. A wrong bell costs time.",
			"Number the bells 1-4 left to right and call the numbers out loud while it plays. It's 6 notes long.",
		},
		[3] = {
			"The console wants a time. Whose time? Read the memorial plaque on the east wall.",
			"Turn the time of death into 24-hour time.",
			"Example: 'a quarter past seven in the evening' = 19:15, so you'd type 1915.",
		},
	}

	function impl.getStage()
		return stage
	end

	function impl.onDeadline(deadline)
		if moltenTween then
			moltenTween:Cancel()
		end
		local remaining = math.max(deadline - workspace:GetServerTimeNow(), 0.1)
		moltenTween = Build.tween(molten, remaining, { Size = V(62, 7, 62), CFrame = CFrame.new(at(0, 2, 0)) }, Enum.EasingStyle.Linear, Enum.EasingDirection.InOut)
	end

	function impl.onCode(player, code)
		if stage ~= 3 then
			return
		end
		if code == finalCode then
			stage = 4
			running = false
			ctx.closeKeypads()
			consoleText.Text = "TIME\nRESTORED"
			if moltenTween then
				moltenTween:Cancel()
			end
			moltenTween = Build.tween(molten, 3, MOLTEN_START)
			ctx.sound(console, "Success", 0.5, 1)
			ctx.notify(("%s restored the Clockmaker's Heart. The brass drains. Time moves again."):format(player.DisplayName), GOLD, 7)
			ctx.solve()
		else
			ctx.addTime(-Config.WrongFinalCodePenalty)
			ctx.sound(console, "Wrong", 0.6)
			ctx.notify(("Wrong time. The Heart shudders. -%ds"):format(Config.WrongFinalCodePenalty), RED, 4)
		end
	end

	function impl.reset()
		stage, progress, playing, running = 1, 0, false, true
		swingT = 0

		-- Scramble lights out from the solved state (guarantees it's solvable)
		repeat
			for c = 1, GRID do
				for r = 1, GRID do
					setTile(tiles[c][r], true)
				end
			end
			local cells = {}
			for c = 1, GRID do
				for r = 1, GRID do
					table.insert(cells, { c, r })
				end
			end
			for i = #cells, 2, -1 do
				local j = rng:NextInteger(1, i)
				cells[i], cells[j] = cells[j], cells[i]
			end
			for i = 1, 5 do
				press(cells[i][1], cells[i][2])
			end
		until not allLit()
		for _, prompt in ipairs(tilePrompts) do
			prompt.Enabled = true
		end

		sequence = {}
		for i = 1, SEQ_LENGTH do
			sequence[i] = rng:NextInteger(1, #BELLS)
		end
		for _, bell in ipairs(bells) do
			setBellHeight(bell, BELL_UP, false)
		end

		local phrase
		phrase, finalCode = makeDeathTime(rng)
		plaqueText.Text = ("<b>IN MEMORIAM</b>\nELIAS VORTMANN\nMaster Clockmaker  ·  1802 - 1867\n\n<i>His heart stopped at %s.\nThe vault has kept that moment ever since.</i>"):format(phrase)

		setConsole(false)
		if moltenTween then
			moltenTween:Cancel()
			moltenTween = nil
		end
		molten.Size = MOLTEN_START.Size
		molten.CFrame = MOLTEN_START.CFrame
	end

	return impl
end

return Heart
