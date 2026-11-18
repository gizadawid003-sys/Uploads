--[[
	ROOM 3 — THE MIRROR OBSERVATORY (HARD)
	A pitch-black dome under a ceiling of stars. Elias charted the heavens here.

	Stage 1: Look through the telescope. It names four planets and Roman numerals.
	         Three planet statues (Mars, Jupiter, Saturn) are orrery dials. They are
	         NOT labelled, so you must identify each planet by how it looks.
	         Venus is a decoy. Set each dial to its numeral to power the starlight emitter.
	Stage 2: A laser crosses a 6x6 floor grid. Rotate mirrors (each flips between
	         two 45-degree angles) to guide the beam into the purple crystal.
]]

local Build = require(script.Parent.Parent:WaitForChild("Build"))

local Observatory = {}

Observatory.Size = Vector3.new(60, 24, 60)
Observatory.Theme = {
	wallColor = Color3.fromRGB(22, 22, 34),
	wallMaterial = Enum.Material.Slate,
	floorColor = Color3.fromRGB(36, 36, 52),
	floorMaterial = Enum.Material.Marble,
	ceilingColor = Color3.fromRGB(8, 8, 18),
	ceilingMaterial = Enum.Material.SmoothPlastic,
	doorColor = Color3.fromRGB(60, 60, 80),
	doorMaterial = Enum.Material.Metal,
}

local V = Vector3.new
local FLAT = CFrame.Angles(0, 0, math.rad(90))
local PURPLE = Color3.fromRGB(185, 95, 255)
local GOLD = Color3.fromRGB(240, 200, 110)
local LASER = Color3.fromRGB(255, 45, 60)

-- Laser grid
local N, S = 6, 6 -- cells per side, studs per cell
local EMIT_ROW = 2
local TARGET_C, TARGET_R = N + 1, 1
local SOLUTION = { { 3, 2 }, { 3, 5 }, { 5, 5 }, { 5, 1 } } -- mirrors on the true path
local DECOYS = { { 1, 4 }, { 4, 3 }, { 6, 4 }, { 2, 1 } }
local BLOCKERS = { { 2, 3 }, { 6, 2 }, { 4, 4 } }

local ROMAN = { "I", "II", "III", "IV", "V", "VI", "VII", "VIII" }
local PLANETS = { "Mars", "Jupiter", "Saturn" }
local STATION_Z = { Saturn = 6, Mars = 15, Jupiter = 24 }

local function key(c, r)
	return c .. "," .. r
end

function Observatory.build(ctx)
	local P, at = ctx.part, ctx.at
	local rng = Random.new()
	local starRng = Random.new(42)

	local function cellPos(c, r, y)
		return at((c - (N + 1) / 2) * S, y or 3, (r - (N + 1) / 2) * S)
	end

	-- Starry ceiling
	for _ = 1, 110 do
		local blue = starRng:NextNumber() < 0.3
		P({
			Name = "Star",
			Shape = Enum.PartType.Ball,
			Size = V(1, 1, 1) * starRng:NextNumber(0.2, 0.45),
			Position = at(starRng:NextNumber(-29, 29), 23.8, starRng:NextNumber(-29, 29)),
			Color = blue and Color3.fromRGB(170, 200, 255) or Color3.fromRGB(255, 250, 235),
			Material = Enum.Material.Neon,
			CanCollide = false,
		})
	end
	for _, o in ipairs({ { -20, -20 }, { 20, 20 }, { -20, 20 }, { 20, -20 } }) do
		local orb = P({ Name = "NebulaLight", Size = V(1, 1, 1), Position = at(o[1], 22, o[2]), Transparency = 1, CanCollide = false })
		Build.light(orb, Color3.fromRGB(110, 80, 200), 40, 0.8)
	end

	local sign = P({ Name = "RoomSign", Size = V(18, 3.5, 0.2), Position = at(0, 11, -29.4), Color = Color3.fromRGB(15, 15, 25), Material = Enum.Material.SmoothPlastic })
	Build.sign(sign, Enum.NormalId.Back, "THE MIRROR OBSERVATORY\nAlign the heavens. Then bend the light.", { color = GOLD, font = Enum.Font.Antique })

	-- Floor grid
	for c = 1, N do
		for r = 1, N do
			local p = cellPos(c, r, 0.05)
			P({
				Name = "GridTile",
				Size = V(S - 0.3, 0.1, S - 0.3),
				Position = p,
				Color = (c + r) % 2 == 0 and Color3.fromRGB(34, 34, 56) or Color3.fromRGB(48, 46, 74),
				Material = Enum.Material.SmoothPlastic,
			})
		end
	end

	-- Telescope (north-east... well, south-east corner)
	P({ Name = "TelescopeBase", Shape = Enum.PartType.Cylinder, Size = V(0.8, 4, 4), CFrame = CFrame.new(at(22, 0.4, -22)) * FLAT, Color = Color3.fromRGB(50, 50, 60), Material = Enum.Material.Metal })
	local tPost = P({ Name = "TelescopePost", Size = V(1, 4.5, 1), Position = at(22, 2.6, -22), Color = Color3.fromRGB(70, 70, 80), Material = Enum.Material.Metal })
	P({ Name = "TelescopeTube", Shape = Enum.PartType.Cylinder, Size = V(9, 1.6, 1.6), CFrame = CFrame.new(at(22, 5.8, -22)) * CFrame.Angles(0, math.rad(45), math.rad(35)), Color = GOLD, Material = Enum.Material.Metal })
	local telescopeText = ""
	ctx.prompt(tPost, "Look through", "Telescope", function(player)
		ctx.notifyPlayer(player, telescopeText, PURPLE, 14)
	end, { distance = 8 })

	-- Orrery dials (west wall)
	local stage = 1
	local targets = {}
	local dials = {}

	local function buildPlanet(name, pos)
		if name == "Mars" then
			P({ Name = "Planet", Shape = Enum.PartType.Ball, Size = V(1.8, 1.8, 1.8), Position = pos, Color = Color3.fromRGB(190, 75, 45), Material = Enum.Material.Slate })
		elseif name == "Jupiter" then
			local c = pos + V(0, 0.7, 0)
			local radius = 1.6
			P({ Name = "Planet", Shape = Enum.PartType.Ball, Size = V(3.2, 3.2, 3.2), Position = c, Color = Color3.fromRGB(215, 170, 120), Material = Enum.Material.SmoothPlastic })
			for _, dy in ipairs({ -0.6, 0.1, 0.75 }) do
				local d = 2 * math.sqrt(radius * radius - dy * dy) + 0.08
				P({ Name = "Band", Shape = Enum.PartType.Cylinder, Size = V(0.3, d, d), CFrame = CFrame.new(c + V(0, dy, 0)) * FLAT, Color = Color3.fromRGB(150, 95, 60), Material = Enum.Material.SmoothPlastic })
			end
		else -- Saturn
			P({ Name = "Planet", Shape = Enum.PartType.Ball, Size = V(2.4, 2.4, 2.4), Position = pos, Color = Color3.fromRGB(225, 205, 145), Material = Enum.Material.SmoothPlastic })
			P({ Name = "Ring", Shape = Enum.PartType.Cylinder, Size = V(0.12, 5.4, 5.4), CFrame = CFrame.new(pos) * CFrame.Angles(math.rad(20), 0, math.rad(90)), Color = Color3.fromRGB(200, 180, 130), Material = Enum.Material.SmoothPlastic, Transparency = 0.15 })
		end
	end

	-- Emitter + crystal (defined early so checkDials can use them)
	local emitPos = cellPos(0, EMIT_ROW)
	P({ Name = "EmitterStand", Size = V(1, 2, 1), Position = emitPos - V(0, 2, 0), Color = Color3.fromRGB(60, 60, 70), Material = Enum.Material.Metal })
	P({ Name = "Emitter", Size = V(3, 2.2, 3), Position = emitPos, Color = Color3.fromRGB(70, 70, 85), Material = Enum.Material.DiamondPlate })
	local lens = P({ Name = "Lens", Size = V(0.3, 1.2, 1.2), Position = emitPos + V(1.6, 0, 0), Color = Color3.fromRGB(60, 20, 25), Material = Enum.Material.SmoothPlastic })
	local lensLight = Build.light(lens, LASER, 14, 2)

	local crystalPos = cellPos(TARGET_C, TARGET_R)
	P({ Name = "CrystalStand", Shape = Enum.PartType.Cylinder, Size = V(1.2, 3, 3), CFrame = CFrame.new(crystalPos - V(0, 2.4, 0)) * FLAT, Color = Color3.fromRGB(60, 60, 70), Material = Enum.Material.Metal })
	local crystal = P({ Name = "Crystal", Size = V(1.8, 3.5, 1.8), CFrame = CFrame.new(crystalPos) * CFrame.Angles(0, math.rad(45), math.rad(10)), Color = PURPLE, Material = Enum.Material.Glass, Transparency = 0.25 })
	local crystalLight = Build.light(crystal, PURPLE, 30, 3)

	local function setLens(on)
		lens.Material = on and Enum.Material.Neon or Enum.Material.SmoothPlastic
		lens.Color = on and LASER or Color3.fromRGB(60, 20, 25)
		lensLight.Enabled = on
	end

	local function setCrystal(on)
		crystal.Material = on and Enum.Material.Neon or Enum.Material.Glass
		crystal.Transparency = on and 0 or 0.25
		crystalLight.Enabled = on
	end

	-- Mirrors / blockers
	local mirrors = {}
	local blockers = {}
	for _, b in ipairs(BLOCKERS) do
		blockers[key(b[1], b[2])] = true
		P({ Name = "Pillar", Size = V(3, 14, 3), Position = cellPos(b[1], b[2], 7), Color = Color3.fromRGB(55, 55, 70), Material = Enum.Material.Slate })
		P({ Name = "PillarCap", Size = V(3.6, 0.6, 3.6), Position = cellPos(b[1], b[2], 14.2), Color = GOLD, Material = Enum.Material.Metal })
	end

	local beamFolder = Instance.new("Folder")
	beamFolder.Name = "Beam"
	beamFolder.Parent = ctx.model

	local function trace()
		local pts = { emitPos }
		local c, r, dc, dr = 0, EMIT_ROW, 1, 0
		for _ = 1, 200 do
			c += dc
			r += dr
			if c < 1 or c > N or r < 1 or r > N then
				table.insert(pts, cellPos(c, r))
				return pts, (c == TARGET_C and r == TARGET_R)
			end
			local k = key(c, r)
			if blockers[k] then
				table.insert(pts, cellPos(c, r))
				return pts, false
			end
			local m = mirrors[k]
			if m then
				table.insert(pts, cellPos(c, r))
				if m.type == "A" then
					dc, dr = dr, dc -- "/" style mirror
				else
					dc, dr = -dr, -dc -- "\" style mirror
				end
			end
		end
		return pts, false
	end

	local function redraw()
		beamFolder:ClearAllChildren()
		if stage < 2 then
			return
		end
		local pts, hit = trace()
		for i = 1, #pts - 1 do
			local a, b = pts[i], pts[i + 1]
			local len = (b - a).Magnitude
			if len > 0.05 then
				Build.part({
					Name = "Laser",
					Parent = beamFolder,
					Size = V(0.35, 0.35, len),
					CFrame = CFrame.lookAt((a + b) / 2, b),
					Color = LASER,
					Material = Enum.Material.Neon,
					CanCollide = false,
					CanTouch = false,
					CastShadow = false,
				})
			end
		end
		if hit and not ctx.isSolved() then
			stage = 3
			setCrystal(true)
			ctx.sound(crystal, "Success", 0.8)
			ctx.notify("The starlight strikes the crystal! The observatory hums with light.", PURPLE, 6)
			ctx.solve()
		end
	end

	local function mirrorCF(m)
		return CFrame.new(m.center) * CFrame.Angles(0, m.type == "A" and math.rad(45) or math.rad(-45), 0)
	end

	local function addMirror(c, r)
		local pos = cellPos(c, r, 0)
		local base = P({ Name = "MirrorBase", Shape = Enum.PartType.Cylinder, Size = V(0.6, 3.4, 3.4), CFrame = CFrame.new(pos + V(0, 0.3, 0)) * FLAT, Color = Color3.fromRGB(90, 90, 105), Material = Enum.Material.Metal })
		P({ Name = "MirrorStem", Size = V(0.4, 1.2, 0.4), Position = pos + V(0, 1, 0), Color = Color3.fromRGB(90, 90, 105), Material = Enum.Material.Metal })
		local m = { c = c, r = r, type = "A", center = pos + V(0, 3, 0) }
		m.plate = P({ Name = "Mirror", Size = V(0.4, 4, 5), CFrame = mirrorCF(m), Color = Color3.fromRGB(190, 225, 255), Material = Enum.Material.Glass, Reflectance = 0.5, Transparency = 0.1 })
		mirrors[key(c, r)] = m
		ctx.prompt(base, "Rotate", "Mirror", function()
			if stage > 2 then
				return
			end
			m.type = m.type == "A" and "B" or "A"
			Build.tween(m.plate, 0.25, { CFrame = mirrorCF(m) })
			ctx.sound(m.plate, "Click", 1.3)
			redraw()
		end, { distance = 7 })
	end
	for _, s in ipairs(SOLUTION) do
		addMirror(s[1], s[2])
	end
	for _, d in ipairs(DECOYS) do
		addMirror(d[1], d[2])
	end

	local function checkDials()
		for _, planet in ipairs(PLANETS) do
			if dials[planet].value ~= targets[planet] then
				return
			end
		end
		stage = 2
		setLens(true)
		ctx.sound(lens, "Success", 0.7)
		ctx.notify("The orrery locks into alignment... a beam of starlight ignites!", PURPLE, 6)
		redraw()
	end

	for _, planet in ipairs(PLANETS) do
		local z = STATION_Z[planet]
		local ped = P({ Name = "OrreryPedestal", Size = V(3, 3.5, 3), Position = at(-26, 1.75, z), Color = Color3.fromRGB(70, 70, 90), Material = Enum.Material.Marble })
		local plate = P({ Name = "DialPlate", Size = V(0.2, 1.8, 2.6), Position = at(-24.4, 2, z), Color = Color3.fromRGB(20, 20, 30), Material = Enum.Material.SmoothPlastic })
		local label = Build.sign(plate, Enum.NormalId.Right, "I", { color = GOLD, font = Enum.Font.Antique })
		buildPlanet(planet, at(-26, 5.6, z))
		local d = { value = 1, label = label }
		dials[planet] = d
		ctx.prompt(ped, "Turn dial", "Orrery Dial", function()
			if stage >= 2 then
				return
			end
			d.value = d.value % 8 + 1
			label.Text = ROMAN[d.value]
			ctx.sound(ped, "Click", 0.9)
			checkDials()
		end, { distance = 8 })
	end

	local impl = {}
	impl.hints = {
		[1] = {
			"There's a telescope in the corner. Look through it.",
			"The telescope gives planets and Roman numerals. The three planet statues on the west wall are dials. Venus isn't one of them.",
			"Small red = Mars, big striped = Jupiter, ringed = Saturn. Set each statue's dial to its numeral.",
		},
		[2] = {
			"The beam has to reach the purple crystal on the east side. Each mirror flips between two angles.",
			"Not every mirror is on the path. Try tracing backwards from the crystal.",
			"The beam should turn at the 3rd column, run toward the door side, cut across, then climb up to the crystal's row.",
		},
	}

	function impl.getStage()
		return stage
	end

	function impl.reset()
		stage = 1
		for _, planet in ipairs(PLANETS) do
			targets[planet] = rng:NextInteger(2, 8)
			dials[planet].value = 1
			dials[planet].label.Text = "I"
		end
		targets.Venus = rng:NextInteger(1, 8)
		local names = { "Mars", "Jupiter", "Saturn", "Venus" }
		for i = #names, 2, -1 do
			local j = rng:NextInteger(1, i)
			names[i], names[j] = names[j], names[i]
		end
		local parts = {}
		for _, n in ipairs(names) do
			table.insert(parts, ("%s rests at %s"):format(string.upper(n), ROMAN[targets[n]]))
		end
		telescopeText = "You peer through the lens. The heavens whisper:\n" .. table.concat(parts, "   ·   ")

		for _, m in pairs(mirrors) do
			m.type = rng:NextNumber() < 0.5 and "A" or "B"
		end
		local _, hit = trace()
		if hit then
			local first = mirrors[key(SOLUTION[1][1], SOLUTION[1][2])]
			first.type = first.type == "A" and "B" or "A"
		end
		for _, m in pairs(mirrors) do
			m.plate.CFrame = mirrorCF(m)
		end
		beamFolder:ClearAllChildren()
		setLens(false)
		setCrystal(false)
	end

	return impl
end

return Observatory
