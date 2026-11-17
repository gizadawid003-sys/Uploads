--[[
	TOWN BUILDER: an "In This Town" style setting for story videos.

	HOW TO USE (Roblox Studio):
	  1. Open a place (File > New > Baseplate is perfect).
	  2. View tab > click "Command Bar" (a text box appears at the bottom).
	  3. Copy EVERYTHING in this file, paste it into the Command Bar and press Enter.
	  4. The town appears in Workspace inside a folder called "Town".
	     Running it again deletes the old town and builds a fresh one.
	  5. Undo works (Ctrl+Z) if you want to remove it.

	WHAT YOU GET:
	  - A main street with pastel houses on both sides (yards, paths, fences, mailboxes, trees)
	  - Lampposts, lane markings and a zebra crossing
	  - A bakery with a giant donut on the roof
	  - A town square with a big clock tower
	  - A park with a fountain, benches and a swing set
	  - "WELCOME TO <TOWN NAME>" signs at BOTH ends of town
	  - Sunny pastel lighting

	CHANGE THESE IF YOU WANT:
]]
local TOWN_NAME = "MAPLEWICK" -- name on the welcome signs
local SEED = 7 -- change the number to get different house colours/sizes
local STREET_HALF = 300 -- half the length of the main street (studs)

---------------------------------------------------------------------------

local ChangeHistoryService = game:GetService("ChangeHistoryService")
local Lighting = game:GetService("Lighting")
local rng = Random.new(SEED)
local rgb = Color3.fromRGB
local rad = math.rad

local PALETTE = {
	grass = rgb(143, 220, 168),
	grassLight = rgb(169, 232, 189),
	field = rgb(185, 230, 143),
	fieldDark = rgb(166, 219, 127),
	road = rgb(200, 194, 218),
	roadLine = rgb(255, 246, 214),
	sidewalk = rgb(247, 226, 202),
	curb = rgb(233, 211, 189),
	walls = {
		rgb(255, 196, 163),
		rgb(255, 232, 154),
		rgb(168, 230, 207),
		rgb(169, 214, 245),
		rgb(217, 198, 242),
		rgb(255, 183, 197),
	},
	roofs = { rgb(255, 140, 122), rgb(247, 160, 114), rgb(229, 127, 155), rgb(143, 168, 232) },
	window = rgb(189, 230, 255),
	white = rgb(255, 255, 255),
	door = rgb(201, 139, 94),
	trunk = rgb(160, 110, 70),
	leaves = rgb(95, 194, 126),
	leavesLight = rgb(116, 211, 145),
	metal = rgb(74, 93, 138),
	lamp = rgb(255, 242, 179),
	stone = rgb(230, 226, 245),
	water = rgb(127, 211, 255),
	coral = rgb(255, 111, 97),
	yellow = rgb(255, 210, 63),
	ink = rgb(35, 35, 58),
	pink = rgb(255, 158, 196),
	dough = rgb(232, 168, 106),
	sky = rgb(214, 240, 255),
	tower = rgb(255, 227, 184),
	cobble = rgb(243, 217, 196),
}

ChangeHistoryService:SetWaypoint("Before town")

local old = workspace:FindFirstChild("Town")
if old then
	old:Destroy()
end

local town = Instance.new("Folder")
town.Name = "Town"
town.Parent = workspace

local function folder(name: string, parent: Instance): Folder
	local f = Instance.new("Folder")
	f.Name = name
	f.Parent = parent
	return f
end

local partCount = 0

-- Create an anchored part. `shape` is optional (Enum.PartType).
local function block(parent: Instance, name: string, size: Vector3, cf: CFrame, color: Color3, material: Enum.Material?, shape: Enum.PartType?): Part
	local p = Instance.new("Part")
	p.Name = name
	p.Anchored = true
	if shape then
		p.Shape = shape
	end
	p.Size = size
	p.CFrame = cf
	p.Color = color
	p.Material = material or Enum.Material.SmoothPlastic
	p.TopSurface = Enum.SurfaceType.Smooth
	p.BottomSurface = Enum.SurfaceType.Smooth
	p.Parent = parent
	partCount += 1
	return p
end

-- Put big outlined text on one face of a part.
local function label(p: BasePart, face: Enum.NormalId, text: string, color: Color3)
	local g = Instance.new("SurfaceGui")
	g.Face = face
	g.SizingMode = Enum.SurfaceGuiSizingMode.PixelsPerStud
	g.PixelsPerStud = 40
	g.LightInfluence = 0
	local t = Instance.new("TextLabel")
	t.Size = UDim2.fromScale(1, 1)
	t.BackgroundTransparency = 1
	t.Text = text
	t.TextScaled = true
	t.Font = Enum.Font.FredokaOne
	t.TextColor3 = color
	t.TextStrokeColor3 = PALETTE.ink
	t.TextStrokeTransparency = 0
	t.Parent = g
	g.Parent = p
end

local function pick(list)
	return list[rng:NextInteger(1, #list)]
end

---------------------------------------------------------------------------
-- GROUND, ROADS, SIDEWALKS
---------------------------------------------------------------------------
local ground = folder("Ground", town)
local ROAD_W = 24
local SIDE_W = 8
local ROAD_EDGE = ROAD_W / 2
local WALK_EDGE = ROAD_EDGE + SIDE_W
local ROAD_END = STREET_HALF + 150

block(ground, "Grass", Vector3.new(ROAD_END * 2 + 100, 1, 700), CFrame.new(0, -0.45, 60), PALETTE.grass)

-- farm fields beyond the town limits
for _, dir in { -1, 1 } do
	for i = 0, 5 do
		local col = (i % 2 == 0) and PALETTE.field or PALETTE.fieldDark
		block(ground, "Field", Vector3.new(110, 0.2, 18), CFrame.new(dir * (STREET_HALF + 100), 0.1, -40 - i * 18), col)
		block(ground, "Field", Vector3.new(110, 0.2, 18), CFrame.new(dir * (STREET_HALF + 100), 0.1, 40 + i * 18), col)
	end
end

-- main street (along X)
block(ground, "MainRoad", Vector3.new(ROAD_END * 2, 1, ROAD_W), CFrame.new(0, -0.4, 0), PALETTE.road)
for x = -ROAD_END + 6, ROAD_END - 6, 16 do
	if math.abs(x) > 14 then
		block(ground, "LaneDash", Vector3.new(7, 0.2, 0.8), CFrame.new(x, 0.15, 0), PALETTE.roadLine)
	end
end
-- zebra crossing
for i = -4, 4 do
	block(ground, "Crossing", Vector3.new(1.6, 0.2, ROAD_W - 2), CFrame.new(i * 3, 0.15, 0), PALETTE.white)
end

-- sidewalks along main street (gap for the cross street on the north side)
for _, side in { -1, 1 } do
	local z = side * (ROAD_EDGE + SIDE_W / 2)
	if side == 1 then
		local len = STREET_HALF + 20 - 18
		block(ground, "Sidewalk", Vector3.new(len, 1, SIDE_W), CFrame.new(-18 - len / 2, 0.1, z), PALETTE.sidewalk)
		block(ground, "Sidewalk", Vector3.new(len, 1, SIDE_W), CFrame.new(18 + len / 2, 0.1, z), PALETTE.sidewalk)
	else
		block(ground, "Sidewalk", Vector3.new((STREET_HALF + 20) * 2, 1, SIDE_W), CFrame.new(0, 0.1, z), PALETTE.sidewalk)
	end
end

-- cross street going north to the town square
local SQUARE_Z0 = 130
local crossLen = SQUARE_Z0 - ROAD_EDGE
block(ground, "CrossRoad", Vector3.new(20, 1, crossLen), CFrame.new(0, -0.4, ROAD_EDGE + crossLen / 2), PALETTE.road)
for _, sx in { -1, 1 } do
	block(ground, "CrossSidewalk", Vector3.new(SIDE_W, 1, crossLen - SIDE_W), CFrame.new(sx * (10 + SIDE_W / 2), 0.1, WALK_EDGE + (crossLen - SIDE_W) / 2), PALETTE.sidewalk)
end
for z = WALK_EDGE + 8, SQUARE_Z0 - 8, 16 do
	block(ground, "LaneDash", Vector3.new(0.8, 0.2, 7), CFrame.new(0, 0.15, z), PALETTE.roadLine)
end

---------------------------------------------------------------------------
-- TREES
---------------------------------------------------------------------------
local trees = folder("Trees", town)
local function tree(pos: Vector3, s: number)
	local m = Instance.new("Model")
	m.Name = "Tree"
	m.Parent = trees
	block(m, "Trunk", Vector3.new(1.6, 7, 1.6) * s, CFrame.new(pos + Vector3.new(0, 3.5 * s, 0)), PALETTE.trunk)
	block(m, "Leaves", Vector3.new(8, 5, 8) * s, CFrame.new(pos + Vector3.new(0, 8.5 * s, 0)) * CFrame.Angles(0, rad(rng:NextInteger(0, 45)), 0), PALETTE.leaves)
	block(m, "LeavesTop", Vector3.new(5.5, 4, 5.5) * s, CFrame.new(pos + Vector3.new(0, 12 * s, 0)) * CFrame.Angles(0, rad(rng:NextInteger(0, 45)), 0), PALETTE.leavesLight)
end

---------------------------------------------------------------------------
-- HOUSES
---------------------------------------------------------------------------
local houses = folder("Houses", town)
local BAKERY_X = -110
local HOUSE_Z = 44

local function house(x: number, side: number, index: number)
	local m = Instance.new("Model")
	m.Name = "House" .. index
	m.Parent = houses

	local w = rng:NextInteger(18, 24)
	local h = rng:NextInteger(11, 15)
	local d = 16
	-- local space: the front of the house faces -Z (towards the road)
	local base = CFrame.new(x, 0, side * HOUSE_Z) * CFrame.Angles(0, side == 1 and 0 or math.pi, 0)
	local function at(lx, ly, lz)
		return base * CFrame.new(lx, ly, lz)
	end

	local wall = pick(PALETTE.walls)
	local roof = pick(PALETTE.roofs)

	block(m, "Foundation", Vector3.new(w + 1, 1, d + 1), at(0, 0.5, 0), PALETTE.stone)
	block(m, "Walls", Vector3.new(w, h, d), at(0, 1 + h / 2, 0), wall)

	-- gable roof: two sloped slabs + a stepped (blocky) gable fill
	local a = rad(32)
	local rh = (d / 2) * math.tan(a)
	local slab = (d / 2) / math.cos(a) + 1.4
	block(m, "RoofFront", Vector3.new(w + 2, 0.8, slab), at(0, 1 + h + rh / 2, -d / 4) * CFrame.Angles(-a, 0, 0), roof)
	block(m, "RoofBack", Vector3.new(w + 2, 0.8, slab), at(0, 1 + h + rh / 2, d / 4) * CFrame.Angles(a, 0, 0), roof)
	for k = 0, 3 do
		local width = d * (1 - (k + 0.5) / 4)
		block(m, "Gable", Vector3.new(w - 0.2, rh / 4, width), at(0, 1 + h + rh / 4 * (k + 0.5), 0), wall)
	end
	if rng:NextNumber() < 0.45 then
		block(m, "Chimney", Vector3.new(2.5, 6, 2.5), at(w / 3, 1 + h + rh * 0.6, d / 4), rgb(244, 167, 154))
	end

	-- door and windows
	local doorX = (rng:NextNumber() < 0.5) and -w / 4 or w / 4
	block(m, "DoorFrame", Vector3.new(5, 8, 0.3), at(doorX, 1 + 4, -d / 2 - 0.1), PALETTE.white)
	block(m, "Door", Vector3.new(4, 7, 0.4), at(doorX, 1 + 3.5, -d / 2 - 0.25), pick(PALETTE.roofs))
	block(m, "DoorKnob", Vector3.new(0.5, 0.5, 0.4), at(doorX + 1.3, 1 + 3.5, -d / 2 - 0.5), PALETTE.yellow)
	block(m, "Step", Vector3.new(6, 0.6, 2), at(doorX, 0.3, -d / 2 - 1.2), PALETTE.stone)

	local function window(lx, ly)
		block(m, "WindowFrame", Vector3.new(4.6, 4.6, 0.3), at(lx, ly, -d / 2 - 0.1), PALETTE.white)
		block(m, "Window", Vector3.new(3.8, 3.8, 0.3), at(lx, ly, -d / 2 - 0.25), PALETTE.window)
		block(m, "WindowBar", Vector3.new(0.3, 3.8, 0.35), at(lx, ly, -d / 2 - 0.3), PALETTE.white)
	end
	window(-doorX, 1 + 4.5)
	if h >= 13 then
		window(-w / 4, 1 + h - 3)
		window(w / 4, 1 + h - 3)
	end

	-- front yard: path, fence, mailbox, maybe a tree
	local yardFront = -(HOUSE_Z - WALK_EDGE) -- local z of the sidewalk edge
	local pathLen = -d / 2 - yardFront
	block(m, "Path", Vector3.new(4, 0.3, pathLen), at(doorX, 0.15, yardFront + pathLen / 2), PALETTE.sidewalk)

	local fz = yardFront + 1.5
	local fenceLeft = -16
	local fenceRight = 16
	for _, seg in { { fenceLeft, doorX - 3 }, { doorX + 3, fenceRight } } do
		local x0, x1 = seg[1], seg[2]
		local len = x1 - x0
		if len > 1 then
			block(m, "FenceRail", Vector3.new(len, 0.4, 0.3), at(x0 + len / 2, 1.4, fz), PALETTE.white)
			block(m, "FenceRail", Vector3.new(len, 0.4, 0.3), at(x0 + len / 2, 2.5, fz), PALETTE.white)
			for px = x0, x1, 2 do
				block(m, "Picket", Vector3.new(0.5, 3.2, 0.4), at(px, 1.6, fz), PALETTE.white)
			end
		end
	end

	block(m, "MailboxPost", Vector3.new(0.4, 3.5, 0.4), at(doorX + 4, 1.75, fz - 1), PALETTE.door)
	block(m, "Mailbox", Vector3.new(1.4, 1.3, 2.2), at(doorX + 4, 3.9, fz - 1), pick(PALETTE.walls))
	block(m, "MailboxFlag", Vector3.new(0.15, 1, 0.3), at(doorX + 4.75, 4.3, fz - 0.8), PALETTE.coral)

	if rng:NextNumber() < 0.6 then
		local tx = (doorX < 0) and 9 or -9
		tree((at(tx, 0, -d / 2 - 6)).Position, 0.8 + rng:NextNumber() * 0.3)
	end
end

local index = 0
for x = -STREET_HALF + 20, STREET_HALF - 20, 34 do
	-- north side: leave room for the cross street and the bakery
	if math.abs(x) >= 36 and math.abs(x - BAKERY_X) >= 34 then
		index += 1
		house(x, 1, index)
	end
	-- south side: leave room for the park
	if math.abs(x) >= 76 then
		index += 1
		house(x, -1, index)
	end
end

---------------------------------------------------------------------------
-- LAMPPOSTS
---------------------------------------------------------------------------
local lamps = folder("Lampposts", town)
for x = -STREET_HALF, STREET_HALF, 40 do
	for _, side in { -1, 1 } do
		if not (side == 1 and math.abs(x) < 22) then
			local z = side * (ROAD_EDGE + 1.3)
			local m = Instance.new("Model")
			m.Name = "Lamppost"
			m.Parent = lamps
			block(m, "Base", Vector3.new(1.6, 1, 1.6), CFrame.new(x, 1.1, z), PALETTE.metal)
			block(m, "Pole", Vector3.new(0.6, 12, 0.6), CFrame.new(x, 7, z), PALETTE.metal)
			block(m, "Cap", Vector3.new(2.4, 0.6, 2.4), CFrame.new(x, 13.9, z), PALETTE.metal)
			local bulb = block(m, "Lamp", Vector3.new(1.8, 1.6, 1.8), CFrame.new(x, 12.9, z), PALETTE.lamp, Enum.Material.Neon)
			local light = Instance.new("PointLight")
			light.Range = 14
			light.Brightness = 1
			light.Color = PALETTE.lamp
			light.Parent = bulb
		end
	end
end

---------------------------------------------------------------------------
-- BAKERY (with a giant donut on the roof)
---------------------------------------------------------------------------
do
	local m = Instance.new("Model")
	m.Name = "Bakery"
	m.Parent = town
	local w, h, d = 36, 16, 22
	local base = CFrame.new(BAKERY_X, 0, HOUSE_Z + 2)
	local function at(lx, ly, lz)
		return base * CFrame.new(lx, ly, lz)
	end
	block(m, "Foundation", Vector3.new(w + 1, 1, d + 1), at(0, 0.5, 0), PALETTE.stone)
	block(m, "Walls", Vector3.new(w, h, d), at(0, 1 + h / 2, 0), rgb(255, 183, 197))
	block(m, "RoofTrim", Vector3.new(w + 2, 1.2, d + 2), at(0, 1 + h + 0.6, 0), rgb(229, 127, 155))
	-- striped awning
	for i = 0, 5 do
		local col = (i % 2 == 0) and PALETTE.coral or PALETTE.white
		block(m, "Awning", Vector3.new(6, 0.5, 5), at(-w / 2 + 3 + i * 6, 1 + h - 4, -d / 2 - 2.2) * CFrame.Angles(rad(-22), 0, 0), col)
	end
	block(m, "ShopWindow", Vector3.new(18, 7, 0.4), at(-6, 1 + 5, -d / 2 - 0.2), PALETTE.window)
	block(m, "WindowFrame", Vector3.new(19, 8, 0.3), at(-6, 1 + 5, -d / 2 - 0.05), PALETTE.white)
	for i = 0, 3 do
		block(m, "BreadLoaf", Vector3.new(3, 1.4, 1.6), at(-12 + i * 4, 1 + 2.4, -d / 2 - 0.6), rgb(226, 161, 91))
	end
	block(m, "Door", Vector3.new(5, 8, 0.4), at(11, 1 + 4, -d / 2 - 0.25), PALETTE.door)
	block(m, "DoorKnob", Vector3.new(0.5, 0.5, 0.4), at(9.6, 1 + 4, -d / 2 - 0.5), PALETTE.yellow)

	local sign = block(m, "SignBoard", Vector3.new(20, 4, 0.6), at(0, 1 + h - 1.5, -d / 2 - 0.4), rgb(255, 243, 209))
	label(sign, Enum.NormalId.Front, "BAKERY", PALETTE.coral)

	-- donut: pole + pink disk + "hole" disk, facing the road
	block(m, "DonutPole", Vector3.new(1, 6, 1), at(0, 1 + h + 3, 0), rgb(140, 106, 90))
	local face = at(0, 1 + h + 11, 0) * CFrame.Angles(0, rad(90), 0)
	block(m, "Donut", Vector3.new(2, 14, 14), face, PALETTE.dough, nil, Enum.PartType.Cylinder)
	block(m, "Icing", Vector3.new(2.3, 12, 12), face, PALETTE.pink, nil, Enum.PartType.Cylinder)
	block(m, "Hole", Vector3.new(2.6, 4.4, 4.4), face, PALETTE.sky, nil, Enum.PartType.Cylinder)
	local sprinkleColors = { PALETTE.yellow, PALETTE.white, rgb(76, 201, 240), rgb(123, 211, 137), PALETTE.coral }
	for i = 1, 12 do
		local ang = (i / 12) * math.pi * 2
		local r = 4.2
		for _, zSide in { -1.2, 1.2 } do
			block(m, "Sprinkle", Vector3.new(0.9, 0.35, 0.3), at(math.cos(ang) * r, 1 + h + 11 + math.sin(ang) * r, zSide) * CFrame.Angles(0, 0, ang * 2), sprinkleColors[(i % 5) + 1])
		end
	end
end

---------------------------------------------------------------------------
-- TOWN SQUARE + CLOCK TOWER
---------------------------------------------------------------------------
do
	local sq = Instance.new("Model")
	sq.Name = "TownSquare"
	sq.Parent = town
	local SQ_W, SQ_D = 90, 70
	local zc = SQUARE_Z0 + SQ_D / 2
	block(sq, "Plaza", Vector3.new(SQ_W, 1, SQ_D), CFrame.new(0, 0.1, zc), PALETTE.cobble, Enum.Material.Cobblestone)

	local tz = zc + 20
	local tower = Instance.new("Model")
	tower.Name = "ClockTower"
	tower.Parent = sq
	block(tower, "Base", Vector3.new(18, 4, 18), CFrame.new(0, 2, tz), PALETTE.stone)
	block(tower, "Shaft", Vector3.new(14, 52, 14), CFrame.new(0, 30, tz), PALETTE.tower)
	block(tower, "Door", Vector3.new(6, 10, 0.5), CFrame.new(0, 9, tz - 7.1), PALETTE.door)
	for i = 0, 2 do
		block(tower, "Window", Vector3.new(3, 5, 0.4), CFrame.new(0, 22 + i * 10, tz - 7.1), PALETTE.window)
	end
	block(tower, "ClockRoom", Vector3.new(16, 14, 16), CFrame.new(0, 63, tz), PALETTE.tower)
	local roofCol = rgb(229, 127, 155)
	block(tower, "Roof1", Vector3.new(18, 2, 18), CFrame.new(0, 71, tz), roofCol)
	block(tower, "Roof2", Vector3.new(13, 3, 13), CFrame.new(0, 73.5, tz), roofCol)
	block(tower, "Roof3", Vector3.new(9, 3, 9), CFrame.new(0, 76.5, tz), roofCol)
	block(tower, "Roof4", Vector3.new(5, 3, 5), CFrame.new(0, 79.5, tz), roofCol)
	block(tower, "Spire", Vector3.new(1, 6, 1), CFrame.new(0, 84, tz), PALETTE.yellow)

	-- a clock on each side, showing ten to twelve (story hint: the town resets at noon!)
	for k = 0, 3 do
		local faceCF = CFrame.new(0, 63, tz) * CFrame.Angles(0, k * math.pi / 2, 0) * CFrame.new(0, 0, -8.2)
		block(tower, "ClockFace", Vector3.new(0.4, 11, 11), faceCF * CFrame.Angles(0, rad(90), 0), PALETTE.white, nil, Enum.PartType.Cylinder)
		block(tower, "ClockRim", Vector3.new(0.3, 12, 12), faceCF * CFrame.new(0, 0, 0.1) * CFrame.Angles(0, rad(90), 0), PALETTE.ink, nil, Enum.PartType.Cylinder)
		for t = 0, 11 do
			local ang = t * math.pi / 6
			block(tower, "Tick", Vector3.new(0.4, 1, 0.2), faceCF * CFrame.new(math.sin(ang) * 4.5, math.cos(ang) * 4.5, -0.3) * CFrame.Angles(0, 0, -ang), PALETTE.ink)
		end
		block(tower, "HourHand", Vector3.new(0.6, 3, 0.2), faceCF * CFrame.new(0, 0, -0.4) * CFrame.Angles(0, 0, rad(-10)) * CFrame.new(0, 1.5, 0), PALETTE.ink)
		block(tower, "MinuteHand", Vector3.new(0.4, 4.4, 0.2), faceCF * CFrame.new(0, 0, -0.5) * CFrame.Angles(0, 0, rad(-60)) * CFrame.new(0, 2.2, 0), PALETTE.coral)
		block(tower, "Center", Vector3.new(0.3, 1, 1), faceCF * CFrame.new(0, 0, -0.6) * CFrame.Angles(0, rad(90), 0), PALETTE.yellow, nil, Enum.PartType.Cylinder)
	end

	-- benches, flower beds and trees around the plaza
	local function bench(cf: CFrame)
		local b = Instance.new("Model")
		b.Name = "Bench"
		b.Parent = sq
		block(b, "Seat", Vector3.new(6, 0.5, 2), cf * CFrame.new(0, 1.8, 0), PALETTE.door)
		block(b, "Back", Vector3.new(6, 2, 0.4), cf * CFrame.new(0, 3, 0.9), PALETTE.door)
		block(b, "Leg", Vector3.new(0.5, 1.6, 1.6), cf * CFrame.new(-2.5, 0.8, 0), PALETTE.metal)
		block(b, "Leg", Vector3.new(0.5, 1.6, 1.6), cf * CFrame.new(2.5, 0.8, 0), PALETTE.metal)
	end
	bench(CFrame.new(-25, 0.6, zc - 5))
	bench(CFrame.new(25, 0.6, zc - 5))
	for _, sx in { -1, 1 } do
		block(sq, "FlowerBed", Vector3.new(14, 1.2, 6), CFrame.new(sx * 30, 0.9, zc + 18), PALETTE.leaves)
		for i = 0, 5 do
			block(sq, "Flower", Vector3.new(1, 1, 1), CFrame.new(sx * 30 - 5 + i * 2, 2, zc + 18 + ((i % 2) * 2 - 1)), (i % 2 == 0) and PALETTE.pink or PALETTE.yellow)
		end
		tree(Vector3.new(sx * 40, 0.6, zc + 28), 1.1)
		tree(Vector3.new(sx * 40, 0.6, zc - 28), 1.0)
	end
end

---------------------------------------------------------------------------
-- PARK (fountain, benches, swing set)
---------------------------------------------------------------------------
do
	local park = Instance.new("Model")
	park.Name = "Park"
	park.Parent = town
	local pz = -(WALK_EDGE + 48)
	block(park, "ParkLawn", Vector3.new(130, 0.3, 92), CFrame.new(0, 0.15, pz), PALETTE.grassLight)
	block(park, "PathNS", Vector3.new(6, 0.4, 92), CFrame.new(0, 0.2, pz), PALETTE.sidewalk)
	block(park, "PathEW", Vector3.new(130, 0.4, 6), CFrame.new(0, 0.2, pz), PALETTE.sidewalk)

	-- fountain (vertical cylinders: rotate the part's X axis up)
	local up = CFrame.Angles(0, 0, rad(90))
	block(park, "Basin", Vector3.new(2.6, 24, 24), CFrame.new(0, 1.3, pz) * up, PALETTE.stone, nil, Enum.PartType.Cylinder)
	local water = block(park, "Water", Vector3.new(0.4, 21, 21), CFrame.new(0, 2.5, pz) * up, PALETTE.water, nil, Enum.PartType.Cylinder)
	water.Transparency = 0.15
	block(park, "Column", Vector3.new(2, 6, 2), CFrame.new(0, 5, pz), PALETTE.stone)
	block(park, "Bowl", Vector3.new(1.2, 9, 9), CFrame.new(0, 8.4, pz) * up, PALETTE.stone, nil, Enum.PartType.Cylinder)
	local bowlWater = block(park, "BowlWater", Vector3.new(0.3, 7.6, 7.6), CFrame.new(0, 9, pz) * up, PALETTE.water, nil, Enum.PartType.Cylinder)
	bowlWater.Transparency = 0.15
	local spout = block(park, "Spout", Vector3.new(0.9, 3.5, 0.9), CFrame.new(0, 10.8, pz), PALETTE.water, Enum.Material.Neon)
	spout.Transparency = 0.3

	-- benches facing the fountain
	for k = 0, 3 do
		local ang = k * math.pi / 2 + math.pi / 4
		local cf = CFrame.new(math.sin(ang) * 22, 0.3, pz + math.cos(ang) * 22) * CFrame.Angles(0, ang, 0)
		block(park, "BenchSeat", Vector3.new(6, 0.5, 2), cf * CFrame.new(0, 1.8, 0), PALETTE.door)
		block(park, "BenchBack", Vector3.new(6, 2, 0.4), cf * CFrame.new(0, 3, 0.9), PALETTE.door)
		block(park, "BenchLeg", Vector3.new(0.5, 1.6, 1.6), cf * CFrame.new(-2.5, 0.8, 0), PALETTE.metal)
		block(park, "BenchLeg", Vector3.new(0.5, 1.6, 1.6), cf * CFrame.new(2.5, 0.8, 0), PALETTE.metal)
	end

	-- swing set
	local sx, sz = 40, pz - 26
	local frameCol = rgb(143, 168, 232)
	block(park, "SwingBar", Vector3.new(14, 0.8, 0.8), CFrame.new(sx, 10, sz), rgb(229, 127, 155))
	for _, ex in { -7, 7 } do
		block(park, "SwingLeg", Vector3.new(0.7, 10.5, 0.7), CFrame.new(sx + ex, 5, sz - 2) * CFrame.Angles(rad(-12), 0, 0), frameCol)
		block(park, "SwingLeg", Vector3.new(0.7, 10.5, 0.7), CFrame.new(sx + ex, 5, sz + 2) * CFrame.Angles(rad(12), 0, 0), frameCol)
	end
	for _, ox in { -3, 3 } do
		block(park, "Chain", Vector3.new(0.15, 7, 0.15), CFrame.new(sx + ox - 1, 6.3, sz), PALETTE.ink)
		block(park, "Chain", Vector3.new(0.15, 7, 0.15), CFrame.new(sx + ox + 1, 6.3, sz), PALETTE.ink)
		block(park, "SwingSeat", Vector3.new(2.6, 0.4, 1.4), CFrame.new(sx + ox, 2.7, sz), PALETTE.yellow)
	end

	for _, p in { { -55, -20 }, { 55, -20 }, { -55, 20 }, { -30, 38 }, { 25, 38 }, { -60, -40 }, { 60, 40 } } do
		tree(Vector3.new(p[1], 0.3, pz + p[2]), 0.9 + rng:NextNumber() * 0.4)
	end
end

---------------------------------------------------------------------------
-- WELCOME SIGNS (the same words on both sides...)
---------------------------------------------------------------------------
for _, dir in { -1, 1 } do
	local m = Instance.new("Model")
	m.Name = "WelcomeSign"
	m.Parent = town
	local base = CFrame.new(dir * (STREET_HALF + 30), 0, -(WALK_EDGE + 8)) * CFrame.Angles(0, rad(90), 0)
	block(m, "Post", Vector3.new(0.9, 7, 0.9), base * CFrame.new(-6, 3.5, 0), PALETTE.door)
	block(m, "Post", Vector3.new(0.9, 7, 0.9), base * CFrame.new(6, 3.5, 0), PALETTE.door)
	local board = block(m, "Board", Vector3.new(16, 7, 0.6), base * CFrame.new(0, 8.5, 0), rgb(255, 243, 209))
	local text = "WELCOME TO\n" .. TOWN_NAME
	label(board, Enum.NormalId.Front, text, PALETTE.coral)
	label(board, Enum.NormalId.Back, text, PALETTE.coral)
end

---------------------------------------------------------------------------
-- SUNNY PASTEL LIGHTING
---------------------------------------------------------------------------
Lighting.ClockTime = 14
Lighting.Brightness = 3
Lighting.Ambient = rgb(120, 120, 140)
Lighting.OutdoorAmbient = rgb(165, 165, 185)
Lighting.GlobalShadows = true

local atmo = Lighting:FindFirstChildOfClass("Atmosphere")
if not atmo then
	atmo = Instance.new("Atmosphere")
	atmo.Parent = Lighting
end
atmo.Density = 0.25
atmo.Offset = 0.1
atmo.Color = rgb(214, 240, 255)
atmo.Decay = rgb(255, 214, 230)
atmo.Glare = 0
atmo.Haze = 1

local cc = Lighting:FindFirstChild("TownColor")
if not cc then
	cc = Instance.new("ColorCorrectionEffect")
	cc.Name = "TownColor"
	cc.Parent = Lighting
end
cc.Saturation = 0.15
cc.Contrast = 0.05
cc.Brightness = 0.02

-- point the editor camera down the main street
workspace.CurrentCamera.CFrame = CFrame.lookAt(Vector3.new(-70, 28, -55), Vector3.new(0, 6, 30))

ChangeHistoryService:SetWaypoint("Built town")
print(("Built %s: %d parts. Look in Workspace > Town."):format(TOWN_NAME, partCount))
