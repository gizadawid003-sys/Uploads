--[[
	ROOM 1 — THE TICKING STUDY (EASY)
	Elias's Victorian workshop. The grandfather clock has stopped because its three
	brass gears ("hearts") were hidden around the room.

	Puzzle: read the riddle note -> find 3 gears (fireplace, top of bookshelf,
	under the armchair) -> insert them into the mechanism next to the door.
]]

local RunService = game:GetService("RunService")
local Build = require(script.Parent.Parent:WaitForChild("Build"))

local Study = {}

Study.Size = Vector3.new(40, 16, 40)
Study.Theme = {
	wallColor = Color3.fromRGB(120, 62, 48),
	wallMaterial = Enum.Material.Brick,
	floorColor = Color3.fromRGB(110, 74, 46),
	floorMaterial = Enum.Material.WoodPlanks,
	ceilingColor = Color3.fromRGB(72, 46, 30),
	ceilingMaterial = Enum.Material.Wood,
	doorColor = Color3.fromRGB(64, 38, 22),
	doorMaterial = Enum.Material.Wood,
}

local V = Vector3.new
local FLAT = CFrame.Angles(0, 0, math.rad(90)) -- cylinder lying flat (axle vertical)
local FACE_Z = CFrame.Angles(0, math.rad(90), 0) -- cylinder facing along Z
local BRASS = Color3.fromRGB(212, 165, 72)
local DARK_WOOD = Color3.fromRGB(62, 40, 26)
local CREAM = Color3.fromRGB(240, 230, 205)
local WARM = Color3.fromRGB(255, 196, 130)

local RIDDLE = 'A crumpled note in slanted ink:\n"My study keeps three hearts of brass.\nOne warms its hands where embers glow.\nOne reads above the stories told.\nOne rests beneath the weary.\nReturn them to the clock, and it will let you go."  - E.V.'

function Study.build(ctx)
	local P, at = ctx.part, ctx.at
	local rng = Random.new(1867)

	-- Room sign (south wall, facing into the room)
	local sign = P({ Name = "RoomSign", Size = V(14, 3, 0.2), Position = at(0, 10, -19.4), Color = DARK_WOOD, Material = Enum.Material.Wood })
	Build.sign(sign, Enum.NormalId.Back, "THE TICKING STUDY\nFind what keeps the clock alive.", { color = BRASS })

	-- Rug + chandelier
	P({ Name = "Rug", Size = V(16, 0.1, 12), Position = at(0, 0.05, -2), Color = Color3.fromRGB(120, 25, 32), Material = Enum.Material.Fabric })
	P({ Name = "RugTrim", Size = V(17, 0.08, 13), Position = at(0, 0.04, -2), Color = BRASS, Material = Enum.Material.Fabric })
	P({ Name = "ChandelierChain", Size = V(0.2, 2, 0.2), Position = at(0, 15, 0), Color = BRASS, Material = Enum.Material.Metal })
	local chandelier = P({ Name = "Chandelier", Shape = Enum.PartType.Cylinder, Size = V(0.6, 4, 4), CFrame = CFrame.new(at(0, 13.8, 0)) * FLAT, Color = BRASS, Material = Enum.Material.Metal })
	Build.light(chandelier, WARM, 42, 1.6)
	for i = 1, 6 do
		local a = i / 6 * math.pi * 2
		P({ Name = "Candle", Size = V(0.3, 0.7, 0.3), Position = at(math.cos(a) * 1.7, 14.4, math.sin(a) * 1.7), Color = WARM, Material = Enum.Material.Neon })
	end

	-- Desk with the riddle note and a lamp
	P({ Name = "Desk", Size = V(8, 0.6, 4), Position = at(-12, 3, 8), Color = DARK_WOOD, Material = Enum.Material.Wood })
	for _, o in ipairs({ { -3.6, -1.6 }, { 3.6, -1.6 }, { -3.6, 1.6 }, { 3.6, 1.6 } }) do
		P({ Name = "DeskLeg", Size = V(0.5, 2.7, 0.5), Position = at(-12 + o[1], 1.35, 8 + o[2]), Color = DARK_WOOD, Material = Enum.Material.Wood })
	end
	P({ Name = "LampBase", Size = V(0.8, 0.2, 0.8), Position = at(-14.8, 3.4, 9), Color = BRASS, Material = Enum.Material.Metal })
	P({ Name = "LampStem", Size = V(0.2, 1.2, 0.2), Position = at(-14.8, 4, 9), Color = BRASS, Material = Enum.Material.Metal })
	local lampBulb = P({ Name = "LampBulb", Shape = Enum.PartType.Ball, Size = V(1, 1, 1), Position = at(-14.8, 4.8, 9), Color = WARM, Material = Enum.Material.Neon })
	Build.light(lampBulb, WARM, 14, 1.2)
	local note = P({ Name = "Note", Size = V(1.6, 0.05, 2.2), CFrame = CFrame.new(at(-11, 3.33, 8)) * CFrame.Angles(0, math.rad(12), 0), Color = CREAM, Material = Enum.Material.SmoothPlastic })
	ctx.prompt(note, "Read", "Crumpled Note", function(player)
		ctx.notifyPlayer(player, RIDDLE, CREAM, 14)
	end, { distance = 8 })

	-- Bookshelf (west wall)
	P({ Name = "Bookshelf", Size = V(2.5, 9, 10), Position = at(-18.75, 4.5, -8), Color = DARK_WOOD, Material = Enum.Material.Wood })
	for _, rowY in ipairs({ 0.4, 3.4, 6.4 }) do
		P({ Name = "Shelf", Size = V(2.7, 0.2, 10), Position = at(-18.6, rowY - 0.1, -8), Color = Color3.fromRGB(90, 60, 38), Material = Enum.Material.Wood })
		local z = -12.6
		while z < -3.6 do
			local h = rng:NextNumber(1.6, 2.5)
			local w = rng:NextNumber(0.45, 0.8)
			P({
				Name = "Book",
				Size = V(1.8, h, w),
				Position = at(-17.9, rowY + h / 2, z + w / 2),
				Color = Color3.fromHSV(rng:NextNumber(), rng:NextNumber(0.4, 0.8), rng:NextNumber(0.3, 0.7)),
				Material = Enum.Material.SmoothPlastic,
			})
			z += w + 0.05
		end
	end

	-- Fireplace (east wall)
	P({ Name = "FireBack", Size = V(1, 6, 6), Position = at(19.5, 3, 0), Color = Color3.fromRGB(40, 30, 28), Material = Enum.Material.Brick })
	P({ Name = "JambL", Size = V(3, 6, 2), Position = at(18.5, 3, -4), Color = Color3.fromRGB(150, 80, 60), Material = Enum.Material.Brick })
	P({ Name = "JambR", Size = V(3, 6, 2), Position = at(18.5, 3, 4), Color = Color3.fromRGB(150, 80, 60), Material = Enum.Material.Brick })
	P({ Name = "Mantel", Size = V(3.6, 1.5, 11), Position = at(18.2, 6.75, 0), Color = DARK_WOOD, Material = Enum.Material.Wood })
	P({ Name = "Chimney", Size = V(3, 8.5, 10), Position = at(18.5, 11.75, 0), Color = Color3.fromRGB(150, 80, 60), Material = Enum.Material.Brick })
	P({ Name = "Hearth", Size = V(3, 0.2, 6), Position = at(18.5, 0.1, 0), Color = Color3.fromRGB(30, 30, 32), Material = Enum.Material.Slate })
	local log = P({ Name = "Log", Shape = Enum.PartType.Cylinder, Size = V(3.4, 0.8, 0.8), CFrame = CFrame.new(at(18.4, 0.6, -0.6)) * FACE_Z, Color = Color3.fromRGB(70, 45, 30), Material = Enum.Material.Wood })
	P({ Name = "Log", Shape = Enum.PartType.Cylinder, Size = V(3, 0.7, 0.7), CFrame = CFrame.new(at(18.8, 0.6, 0.6)) * FACE_Z, Color = Color3.fromRGB(80, 50, 32), Material = Enum.Material.Wood })
	local fire = Instance.new("Fire")
	fire.Size = 5
	fire.Heat = 9
	fire.Color = Color3.fromRGB(255, 140, 40)
	fire.SecondaryColor = Color3.fromRGB(255, 60, 20)
	fire.Parent = log
	local fireLight = Build.light(log, Color3.fromRGB(255, 140, 60), 22, 2)

	-- Armchair
	local GREEN = Color3.fromRGB(40, 80, 55)
	P({ Name = "ChairSeat", Size = V(5, 1.6, 4.4), Position = at(8, 0.8, -8), Color = GREEN, Material = Enum.Material.Fabric })
	P({ Name = "ChairBack", Size = V(5, 4, 1), Position = at(8, 2.6, -10.7), Color = GREEN, Material = Enum.Material.Fabric })
	P({ Name = "ChairArmL", Size = V(1, 2.6, 4.4), Position = at(5, 1.3, -8), Color = GREEN, Material = Enum.Material.Fabric })
	P({ Name = "ChairArmR", Size = V(1, 2.6, 4.4), Position = at(11, 1.3, -8), Color = GREEN, Material = Enum.Material.Fabric })

	-- Grandfather clock with swinging pendulum
	P({ Name = "GrandfatherClock", Size = V(3, 10, 2), Position = at(12, 5, 18.5), Color = DARK_WOOD, Material = Enum.Material.Wood })
	P({ Name = "ClockCrown", Size = V(3.6, 0.8, 2.4), Position = at(12, 10.4, 18.5), Color = BRASS, Material = Enum.Material.Metal })
	P({ Name = "ClockFace", Shape = Enum.PartType.Cylinder, Size = V(0.2, 2.4, 2.4), CFrame = CFrame.new(at(12, 8, 17.45)) * FACE_Z, Color = CREAM, Material = Enum.Material.SmoothPlastic })
	P({ Name = "ClockWindow", Size = V(2, 4, 0.1), Position = at(12, 4, 17.45), Color = Color3.fromRGB(200, 220, 230), Material = Enum.Material.Glass, Transparency = 0.6, CanCollide = false })
	local pivotCF = CFrame.new(at(12, 6, 17.3))
	local rod = P({ Name = "PendulumRod", Size = V(0.15, 3, 0.15), Color = BRASS, Material = Enum.Material.Metal, CanCollide = false, CFrame = pivotCF })
	local bob = P({ Name = "PendulumBob", Shape = Enum.PartType.Cylinder, Size = V(0.2, 1, 1), Color = BRASS, Material = Enum.Material.Metal, CanCollide = false, CFrame = pivotCF })

	-- Portraits for flavour
	for _, x in ipairs({ -10, 10 }) do
		P({ Name = "PortraitFrame", Size = V(4.4, 5.4, 0.3), Position = at(x, 8, -19.75), Color = BRASS, Material = Enum.Material.Metal })
		local canvas = P({ Name = "Portrait", Size = V(3.8, 4.8, 0.1), Position = at(x, 8, -19.55), Color = Color3.fromRGB(45, 35, 40), Material = Enum.Material.SmoothPlastic })
		Build.sign(canvas, Enum.NormalId.Back, x < 0 and "E. Vortmann\n1802" or "Tempus\nFugit", { color = Color3.fromRGB(200, 180, 140) })
	end

	-- Mechanism (north wall, left of the door)
	P({ Name = "MechanismPanel", Size = V(7, 5, 0.5), Position = at(-10, 5, 19.25), Color = Color3.fromRGB(80, 60, 40), Material = Enum.Material.Metal })
	local mechSign = P({ Name = "MechanismSign", Size = V(7, 1.2, 0.2), Position = at(-10, 8.2, 19.4), Color = DARK_WOOD, Material = Enum.Material.Wood })
	Build.sign(mechSign, Enum.NormalId.Front, "RETURN THE HEARTS OF BRASS", { color = BRASS, font = Enum.Font.Antique })
	local mechButton = P({ Name = "MechanismButton", Size = V(7, 5, 0.1), Position = at(-10, 5, 18.95), Transparency = 1, CanCollide = false })

	local sockets = {}
	for i, x in ipairs({ -12.2, -10, -7.8 }) do
		P({ Name = "Socket", Shape = Enum.PartType.Cylinder, Size = V(0.3, 2, 2), CFrame = CFrame.new(at(x, 5, 18.95)) * FACE_Z, Color = Color3.fromRGB(25, 20, 18), Material = Enum.Material.Metal })
		local g = Build.gear(ctx.model, CFrame.new(at(x, 5, 18.7)) * FACE_Z, 0.75, 0.3, 8, BRASS)
		g.setVisible(false)
		sockets[i] = g
	end

	-- The three hidden gears
	local GEAR_SPOTS = {
		{ pos = at(18.2, 0.35, 2.4), distance = 8 }, -- in the fireplace ("warms")
		{ pos = at(-18.75, 9.2, -6), distance = 11 }, -- top of the bookshelf ("reads")
		{ pos = at(8, 0.2, -5.4), distance = 8 }, -- under the armchair ("weary")
	}
	local state = { found = 0, inserted = 0, spinning = false }
	local gears = {}
	for i, spot in ipairs(GEAR_SPOTS) do
		local entry = { taken = false }
		entry.gear = Build.gear(ctx.model, CFrame.new(spot.pos) * FLAT, 0.75, 0.3, 8, BRASS)
		entry.prompt = ctx.prompt(entry.gear.hub, "Pick up", "Brass Gear", function(player)
			if entry.taken then
				return
			end
			entry.taken = true
			entry.prompt.Enabled = false
			entry.gear.setVisible(false)
			state.found += 1
			ctx.sound(entry.gear.hub, "Click")
			ctx.notify(("⚙ %s found a brass gear! (%d/3)"):format(player.DisplayName, state.found), BRASS)
		end, { distance = spot.distance })
		gears[i] = entry
	end

	local mechPrompt
	mechPrompt = ctx.prompt(mechButton, "Insert gears", "Clock Mechanism", function(player)
		if state.inserted >= 3 then
			return
		end
		if state.found <= state.inserted then
			ctx.notifyPlayer(player, "The mechanism has empty sockets. Three brass gears are hidden in this room.", Color3.fromRGB(220, 220, 220))
			return
		end
		for i = state.inserted + 1, state.found do
			sockets[i].setVisible(true)
		end
		state.inserted = state.found
		ctx.sound(mechButton, "Click", 0.8)
		if state.inserted >= 3 then
			mechPrompt.Enabled = false
			state.spinning = true
			ctx.sound(mechButton, "Success", 0.6, 1)
			ctx.notify("DONG... DONG... DONG... The grandfather clock roars back to life!", BRASS, 6)
			ctx.solve()
		else
			ctx.notify(("Gears in the mechanism: %d/3"):format(state.inserted), BRASS)
		end
	end, { distance = 9 })

	-- Animation
	local t = 0
	RunService.Heartbeat:Connect(function(dt)
		t += dt
		local swing = pivotCF * CFrame.Angles(0, 0, math.sin(t * math.pi) * 0.35)
		rod.CFrame = swing * CFrame.new(0, -1.5, 0)
		bob.CFrame = swing * CFrame.new(0, -3, 0) * FACE_Z
		fireLight.Brightness = 1.7 + math.sin(t * 13) * 0.25 + math.sin(t * 7.3) * 0.2
		if state.spinning then
			for i, g in ipairs(sockets) do
				g.setAngle(t * 2 * (i % 2 == 0 and -1 or 1))
			end
		end
	end)

	local impl = {}
	impl.hints = {
		[1] = {
			"Read the crumpled note on the desk - it's a riddle with three clues.",
			"'Warms its hands where embers glow' - check inside the fireplace.",
			"'Reads above the stories told' = top of the bookshelf. 'Rests beneath the weary' = look under the armchair.",
			"Got all three? Put them in the brass mechanism to the LEFT of the exit door.",
		},
	}

	function impl.getStage()
		return state.inserted >= 3 and 2 or 1
	end

	function impl.reset()
		state.found, state.inserted, state.spinning = 0, 0, false
		for _, entry in ipairs(gears) do
			entry.taken = false
			entry.prompt.Enabled = true
			entry.gear.setVisible(true)
		end
		for _, g in ipairs(sockets) do
			g.setVisible(false)
			g.setAngle(0)
		end
		mechPrompt.Enabled = true
	end

	return impl
end

return Study
