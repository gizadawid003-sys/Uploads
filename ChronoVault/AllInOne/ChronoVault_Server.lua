--[[
	CHRONO VAULT - ALL-IN-ONE SERVER SCRIPT (auto-generated, do not edit by hand)
	Paste this into ONE normal Script inside ServerScriptService. That's it.
	Pair it with ChronoVault_Client (a LocalScript in StarterPlayerScripts).
]]

local __modules, __cache = {}, {}
local function __require(name)
	if __cache[name] == nil then
		local fn = __modules[name]
		if not fn then
			error("[ChronoVault] missing bundled module: " .. tostring(name))
		end
		__cache[name] = fn()
	end
	return __cache[name]
end

-- ========================= MODULE: Config =========================
__modules["Config"] = function()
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

end

-- ========================= MODULE: Build =========================
__modules["Build"] = function()
--[[
	Build — helper functions for generating the map from code.
	ModuleScript: ServerScriptService > ChronoVault > Modules > Build
]]

local TweenService = game:GetService("TweenService")
local Debris = game:GetService("Debris")

local Build = {}

local V = Vector3.new
local SKIP = { Parent = true, ClassName = true, Shape = true, Size = true, CFrame = true, Position = true }

-- Creates an anchored part. Shape/Size are applied first and CFrame/Position last
-- so nothing gets nudged while the part is being configured.
function Build.part(props)
	local p = Instance.new(props.ClassName or "Part")
	p.Anchored = true
	p.TopSurface = Enum.SurfaceType.Smooth
	p.BottomSurface = Enum.SurfaceType.Smooth
	if props.Shape then
		p.Shape = props.Shape
	end
	if props.Size then
		p.Size = props.Size
	end
	for k, v in pairs(props) do
		if not SKIP[k] then
			p[k] = v
		end
	end
	if props.CFrame then
		p.CFrame = props.CFrame
	elseif props.Position then
		p.Position = props.Position
	end
	p.Parent = props.Parent
	return p
end

function Build.tween(instance, time, goal, style, direction)
	local tween = TweenService:Create(
		instance,
		TweenInfo.new(time, style or Enum.EasingStyle.Quad, direction or Enum.EasingDirection.Out),
		goal
	)
	tween:Play()
	return tween
end

function Build.light(parent, color, range, brightness, className)
	local light = Instance.new(className or "PointLight")
	light.Color = color
	light.Range = range or 16
	light.Brightness = brightness or 1.5
	light.Shadows = true
	light.Parent = parent
	return light
end

function Build.sound(parent, soundId, volume, speed)
	if not soundId or soundId == "" or not parent then
		return
	end
	local s = Instance.new("Sound")
	s.SoundId = soundId
	s.Volume = volume or 0.6
	s.PlaybackSpeed = speed or 1
	s.RollOffMaxDistance = 90
	s.Parent = parent
	s:Play()
	Debris:AddItem(s, 6)
end

-- Text on one face of a part.
function Build.sign(part, face, text, opts)
	opts = opts or {}
	local gui = Instance.new("SurfaceGui")
	gui.Name = opts.name or "Sign"
	gui.Face = face
	gui.SizingMode = Enum.SurfaceGuiSizingMode.PixelsPerStud
	gui.PixelsPerStud = opts.pps or 30
	gui.LightInfluence = 0
	gui.Parent = part

	local label = Instance.new("TextLabel")
	label.Name = "Text"
	label.BackgroundTransparency = 1
	label.Size = UDim2.fromScale(1, 1)
	label.Font = opts.font or Enum.Font.Garamond
	label.TextColor3 = opts.color or Color3.new(1, 1, 1)
	label.TextScaled = true
	label.TextWrapped = true
	label.RichText = true
	label.TextXAlignment = opts.align or Enum.TextXAlignment.Center
	label.TextYAlignment = opts.alignY or Enum.TextYAlignment.Center
	label.Text = text
	label.Parent = gui

	local pad = Instance.new("UIPadding")
	local px = UDim.new(opts.padding or 0.06, 0)
	pad.PaddingLeft, pad.PaddingRight, pad.PaddingTop, pad.PaddingBottom = px, px, px, px
	pad.Parent = label

	if opts.maxSize then
		local c = Instance.new("UITextSizeConstraint")
		c.MaxTextSize = opts.maxSize
		c.Parent = label
	end
	return label
end

-- Floating text above a part. Size is in studs.
function Build.billboard(part, text, opts)
	opts = opts or {}
	local bb = Instance.new("BillboardGui")
	bb.Name = opts.name or "Billboard"
	local size = opts.size or Vector2.new(10, 3)
	bb.Size = UDim2.fromScale(size.X, size.Y)
	bb.StudsOffset = opts.offset or V(0, 4, 0)
	bb.MaxDistance = opts.maxDistance or 120
	bb.LightInfluence = 0
	bb.AlwaysOnTop = opts.alwaysOnTop or false
	bb.Parent = part

	local label = Instance.new("TextLabel")
	label.Name = "Text"
	label.BackgroundTransparency = 1
	label.Size = UDim2.fromScale(1, 1)
	label.Font = opts.font or Enum.Font.Antique
	label.TextColor3 = opts.color or Color3.new(1, 1, 1)
	label.TextStrokeTransparency = 0.4
	label.TextScaled = true
	label.RichText = true
	label.Text = text
	label.Parent = bb
	return label, bb
end

--[[
	A gear made of a hub, a darker cap and teeth. The gear's axle is the pivot's local X axis.
	Returns { model, hub, parts, offsets, pivot, setAngle(a), setVisible(bool) }.
]]
function Build.gear(parent, pivot, radius, thickness, teeth, color, material, canCollide)
	local model = Instance.new("Model")
	model.Name = "Gear"
	model.Parent = parent
	material = material or Enum.Material.Metal
	canCollide = canCollide or false

	local g = { model = model, parts = {}, offsets = {}, pivot = pivot }
	local function add(part, offset)
		table.insert(g.parts, part)
		table.insert(g.offsets, offset)
	end

	g.hub = Build.part({
		Name = "Hub",
		Parent = model,
		Shape = Enum.PartType.Cylinder,
		Size = V(thickness, radius * 2, radius * 2),
		CFrame = pivot,
		Color = color,
		Material = material,
		CanCollide = canCollide,
	})
	add(g.hub, CFrame.new())

	local cap = Build.part({
		Name = "Cap",
		Parent = model,
		Shape = Enum.PartType.Cylinder,
		Size = V(thickness + 0.1, radius * 0.6, radius * 0.6),
		CFrame = pivot,
		Color = color:Lerp(Color3.new(0, 0, 0), 0.45),
		Material = material,
		CanCollide = false,
	})
	add(cap, CFrame.new())

	local toothH = math.max(radius * 0.28, 0.25)
	local toothW = math.max((radius * 2 * math.pi / teeth) * 0.5, 0.2)
	for i = 1, teeth do
		local a = (i / teeth) * math.pi * 2
		local offset = CFrame.Angles(a, 0, 0) * CFrame.new(0, radius + toothH / 2 - 0.05, 0)
		local tooth = Build.part({
			Name = "Tooth",
			Parent = model,
			Size = V(thickness, toothH, toothW),
			CFrame = pivot * offset,
			Color = color,
			Material = material,
			CanCollide = canCollide,
		})
		add(tooth, offset)
	end

	function g.setAngle(angle)
		local base = g.pivot * CFrame.Angles(angle, 0, 0)
		for i, p in ipairs(g.parts) do
			p.CFrame = base * g.offsets[i]
		end
	end

	function g.setVisible(visible)
		for _, p in ipairs(g.parts) do
			p.Transparency = visible and 0 or 1
		end
	end

	return g
end

--[[
	Builds an enclosed room: floor, 4 walls, ceiling, an exit door in the +Z wall,
	and a short corridor behind the door with a green exit pad.
	`center` is the middle of the floor's top surface.
]]
function Build.shell(parent, center, size, theme)
	local X, Y, Z = size.X, size.Y, size.Z
	local DW, DH = 6, 10 -- door width / height
	local shell = {}

	local function P(name, sz, offset, color, material, extra)
		local props = {
			Name = name,
			Parent = parent,
			Size = sz,
			Position = center + offset,
			Color = color,
			Material = material,
		}
		if extra then
			for k, v in pairs(extra) do
				props[k] = v
			end
		end
		return Build.part(props)
	end

	local wc, wm = theme.wallColor, theme.wallMaterial
	local wallExtra = { Transparency = theme.wallTransparency or 0 }
	local side = (X - DW) / 2

	P("Floor", V(X + 2, 1, Z + 2), V(0, -0.5, 0), theme.floorColor, theme.floorMaterial)
	P("WallW", V(1, Y, Z + 2), V(-X / 2 - 0.5, Y / 2, 0), wc, wm, wallExtra)
	P("WallE", V(1, Y, Z + 2), V(X / 2 + 0.5, Y / 2, 0), wc, wm, wallExtra)
	P("WallS", V(X, Y, 1), V(0, Y / 2, -Z / 2 - 0.5), wc, wm, wallExtra)
	P("WallN_L", V(side, Y, 1), V(-(DW / 2 + side / 2), Y / 2, Z / 2 + 0.5), wc, wm, wallExtra)
	P("WallN_R", V(side, Y, 1), V(DW / 2 + side / 2, Y / 2, Z / 2 + 0.5), wc, wm, wallExtra)
	P("WallN_Top", V(DW, Y - DH, 1), V(0, DH + (Y - DH) / 2, Z / 2 + 0.5), wc, wm, wallExtra)
	P(
		"Ceiling",
		V(X + 2, 1, Z + 2),
		V(0, Y + 0.5, 0),
		theme.ceilingColor,
		theme.ceilingMaterial,
		{ Transparency = theme.ceilingTransparency or 0 }
	)

	-- Exit door
	local door = P("ExitDoor", V(DW, DH, 1.2), V(0, DH / 2, Z / 2 + 0.5), theme.doorColor, theme.doorMaterial)
	local closedCF = door.CFrame

	local exitSign = P("ExitSign", V(DW, 1.4, 0.2), V(0, DH + 1, Z / 2 - 0.15), Color3.fromRGB(25, 25, 25), Enum.Material.SmoothPlastic)
	Build.sign(exitSign, Enum.NormalId.Front, "EXIT", { color = Color3.fromRGB(255, 70, 60), font = Enum.Font.GothamBlack })

	-- Corridor behind the door
	local cz = Z / 2 + 7
	local corridorColor = theme.corridorColor or Color3.fromRGB(30, 30, 36)
	P("CorridorFloor", V(DW + 2, 1, 12), V(0, -0.5, cz), corridorColor, Enum.Material.Slate)
	P("CorridorWallL", V(1, DH, 12), V(-DW / 2 - 0.5, DH / 2, cz), corridorColor, Enum.Material.Slate)
	P("CorridorWallR", V(1, DH, 12), V(DW / 2 + 0.5, DH / 2, cz), corridorColor, Enum.Material.Slate)
	P("CorridorEnd", V(DW + 2, DH, 1), V(0, DH / 2, Z / 2 + 13.5), corridorColor, Enum.Material.Slate)
	local cCeil = P("CorridorCeiling", V(DW + 2, 1, 12), V(0, DH + 0.5, cz), corridorColor, Enum.Material.Slate)
	Build.light(cCeil, Color3.fromRGB(120, 255, 150), 16, 1.5)

	local pad = P(
		"ExitPad",
		V(5, 0.3, 5),
		V(0, 0.15, Z / 2 + 9),
		Color3.fromRGB(80, 255, 130),
		Enum.Material.Neon,
		{ CanCollide = false }
	)
	Build.billboard(pad, "ESCAPE", { size = Vector2.new(6, 1.5), offset = V(0, 3, 0), color = Color3.fromRGB(120, 255, 150) })

	shell.door = door
	shell.exitPad = pad
	shell.spawn = CFrame.lookAt(center + V(0, 3, -Z / 2 + 5), center + V(0, 3, 0))

	function shell.openDoor()
		door.CanCollide = false
		Build.tween(door, 1.6, { CFrame = closedCF - V(0, DH + 0.3, 0) }, Enum.EasingStyle.Sine)
	end

	function shell.closeDoor()
		door.CFrame = closedCF
		door.CanCollide = true
	end

	return shell
end

return Build

end

-- ========================= MODULE: DataService =========================
__modules["DataService"] = function()
--[[
	DataService — saves escapes, points, best times and unlocked rooms.
	ModuleScript: ServerScriptService > ChronoVault > Modules > DataService

	In Studio: publish the place, then Game Settings > Security >
	"Enable Studio Access to API Services" or nothing will save.
]]

local DataStoreService = game:GetService("DataStoreService")
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Config = __require("Config")

local Data = {}

local cache = {}
local names = {}
local ordered = {}

local store
local enabled = pcall(function()
	store = DataStoreService:GetDataStore(Config.DataStoreName)
end)
if not enabled then
	warn("[ChronoVault] DataStores unavailable - progress will not save this session.")
end

local function getOrdered(roomId)
	if not enabled then
		return nil
	end
	if ordered[roomId] == nil then
		local ok, ods = pcall(function()
			return DataStoreService:GetOrderedDataStore(Config.DataStoreName .. "_Best_" .. roomId)
		end)
		ordered[roomId] = ok and ods or false
	end
	return ordered[roomId] or nil
end

local function nameFor(userId)
	if not userId then
		return "???"
	end
	if names[userId] then
		return names[userId]
	end
	local ok, name = pcall(function()
		return Players:GetNameFromUserIdAsync(userId)
	end)
	names[userId] = ok and name or ("Player " .. userId)
	return names[userId]
end

function Data.formatTime(t)
	t = math.max(0, t or 0)
	local m = math.floor(t / 60)
	return string.format("%02d:%05.2f", m, t - m * 60)
end

function Data.load(player)
	local saved, loadFailed = nil, false
	if enabled then
		loadFailed = true
		for _ = 1, 3 do
			local ok, result = pcall(function()
				return store:GetAsync("p_" .. player.UserId)
			end)
			if ok then
				saved, loadFailed = result, false
				break
			end
			task.wait(1)
		end
	end
	if not player.Parent then
		return nil
	end

	local d = { Escapes = 0, Points = 0, Best = {}, Unlocked = 1 }
	if type(saved) == "table" then
		d.Escapes = tonumber(saved.Escapes) or 0
		d.Points = tonumber(saved.Points) or 0
		d.Unlocked = math.clamp(tonumber(saved.Unlocked) or 1, 1, #Config.Rooms)
		if type(saved.Best) == "table" then
			for k, v in pairs(saved.Best) do
				if type(v) == "number" then
					d.Best[k] = v
				end
			end
		end
	end
	-- Never overwrite a real save with defaults because a load failed.
	d.loadFailed = loadFailed
	cache[player] = d

	local ls = Instance.new("Folder")
	ls.Name = "leaderstats"
	local escapes = Instance.new("IntValue")
	escapes.Name = "Escapes"
	escapes.Value = d.Escapes
	escapes.Parent = ls
	local points = Instance.new("IntValue")
	points.Name = "Points"
	points.Value = d.Points
	points.Parent = ls
	ls.Parent = player

	return d
end

function Data.get(player)
	return cache[player]
end

function Data.save(player)
	local d = cache[player]
	if not d or not enabled or d.loadFailed then
		return
	end
	local payload = { Escapes = d.Escapes, Points = d.Points, Best = d.Best, Unlocked = d.Unlocked }
	local ok, err = pcall(function()
		store:SetAsync("p_" .. player.UserId, payload)
	end)
	if not ok then
		warn("[ChronoVault] Save failed for " .. player.Name .. ": " .. tostring(err))
	end
end

function Data.release(player)
	Data.save(player)
	cache[player] = nil
end

function Data.saveAll()
	for player in pairs(cache) do
		Data.save(player)
	end
end

function Data.isUnlocked(player, index)
	if not Config.RequireProgression then
		return true
	end
	local d = cache[player]
	return d ~= nil and index <= d.Unlocked
end

function Data.profile(player)
	local d = cache[player]
	if not d then
		return nil
	end
	return { Unlocked = d.Unlocked, Best = d.Best, Require = Config.RequireProgression }
end

-- Returns best, isNewBest, unlockedNewRoom
function Data.recordEscape(player, roomId, index, seconds, points)
	local d = cache[player]
	if not d then
		return seconds, false, false
	end
	d.Escapes += 1
	d.Points += points

	local prev = d.Best[roomId]
	local newBest = prev == nil or seconds < prev
	if newBest then
		d.Best[roomId] = seconds
		local ods = getOrdered(roomId)
		if ods then
			local centis = math.floor(seconds * 100 + 0.5)
			task.spawn(function()
				pcall(function()
					ods:UpdateAsync("p_" .. player.UserId, function(old)
						if old == nil or centis < old then
							return centis
						end
						return nil
					end)
				end)
			end)
		end
	end

	local unlocked = false
	if index + 1 > d.Unlocked and index + 1 <= #Config.Rooms then
		d.Unlocked = index + 1
		unlocked = true
	end

	local ls = player:FindFirstChild("leaderstats")
	if ls then
		ls.Escapes.Value = d.Escapes
		ls.Points.Value = d.Points
	end

	task.spawn(Data.save, player)
	return d.Best[roomId], newBest, unlocked
end

-- Global top times for a room: { {name=, time=}, ... }
function Data.getTop(roomId, count)
	local ods = getOrdered(roomId)
	if not ods then
		return {}
	end
	local ok, pages = pcall(function()
		return ods:GetSortedAsync(true, count)
	end)
	if not ok or not pages then
		return {}
	end
	local list = {}
	for _, entry in ipairs(pages:GetCurrentPage()) do
		local userId = tonumber(string.match(entry.key, "%d+"))
		table.insert(list, { name = nameFor(userId), time = entry.value / 100 })
	end
	return list
end

return Data

end

-- ========================= MODULE: Lobby =========================
__modules["Lobby"] = function()
--[[
	Lobby — "The Clockwork Plaza": a floating marble disc with a giant working clock
	on the floor (shows real server time), four portals, and record boards.
	ModuleScript: ServerScriptService > ChronoVault > Modules > Lobby
]]

local RunService = game:GetService("RunService")
local Build = __require("Build")

local Lobby = {}

local V = Vector3.new
local BRASS = Color3.fromRGB(205, 160, 75)
local MARBLE = Color3.fromRGB(32, 28, 40)
local CREAM = Color3.fromRGB(236, 226, 200)
local WOOD = Color3.fromRGB(58, 38, 26)
local WARM = Color3.fromRGB(255, 200, 140)
local FLAT = CFrame.Angles(0, 0, math.rad(90)) -- cylinder axis X -> world Y (lying flat)

local LORE = [[<b>THE LEGEND</b>

Elias Vortmann, the last great Clockmaker, built a vault to hold time itself.

The night his heart stopped, the vault shattered. Every room froze in its own broken moment.

Fix each room's clock. Find the way out.

And whatever you do, don't let the brass rise.]]

local HOW_TO = [[<b>HOW TO PLAY</b>

Walk through a portal to enter a room.

Press <b>E</b> on glowing prompts to interact.

Stuck? Press <b>H</b> for a hint (+15s to your time).

Solve every puzzle, the exit door opens. Step on the green pad to escape.

Each escape unlocks the next difficulty.]]

function Lobby.build(root, Config)
	local model = Instance.new("Model")
	model.Name = "Lobby"
	model.Parent = root
	local portalsFolder = Instance.new("Folder")
	portalsFolder.Name = "Portals"
	portalsFolder.Parent = model

	local function P(props)
		props.Parent = props.Parent or model
		return Build.part(props)
	end

	-- Platform
	P({ Name = "Platform", Shape = Enum.PartType.Cylinder, Size = V(2, 150, 150), CFrame = CFrame.new(0, -1, 0) * FLAT, Color = MARBLE, Material = Enum.Material.Marble })
	P({ Name = "PlatformRim", Shape = Enum.PartType.Cylinder, Size = V(3, 154, 154), CFrame = CFrame.new(0, -1.6, 0) * FLAT, Color = BRASS, Material = Enum.Material.Metal })

	-- Floor clock
	P({ Name = "ClockRing", Shape = Enum.PartType.Cylinder, Size = V(0.3, 38, 38), CFrame = CFrame.new(0, 0.1, 0) * FLAT, Color = BRASS, Material = Enum.Material.Metal })
	P({ Name = "ClockFace", Shape = Enum.PartType.Cylinder, Size = V(0.4, 35, 35), CFrame = CFrame.new(0, 0.15, 0) * FLAT, Color = CREAM, Material = Enum.Material.Marble })
	for h = 1, 12 do
		local a = h / 12 * math.pi * 2
		local pos = V(math.sin(a) * 14.5, 0.41, -math.cos(a) * 14.5)
		local major = h % 3 == 0
		P({
			Name = "HourMark",
			Size = V(major and 1.2 or 0.7, 0.12, major and 3 or 1.6),
			CFrame = CFrame.lookAt(pos, V(0, 0.41, 0)),
			Color = major and BRASS or Color3.fromRGB(40, 32, 30),
			Material = major and Enum.Material.Metal or Enum.Material.SmoothPlastic,
			CanCollide = false,
		})
	end
	local hourHand = P({ Name = "HourHand", Size = V(1.4, 0.25, 8), Color = Color3.fromRGB(30, 26, 24), Material = Enum.Material.Metal, CanCollide = false })
	local minuteHand = P({ Name = "MinuteHand", Size = V(0.9, 0.25, 12.5), Color = Color3.fromRGB(30, 26, 24), Material = Enum.Material.Metal, CanCollide = false })
	local secondHand = P({ Name = "SecondHand", Size = V(0.35, 0.25, 14), Color = Color3.fromRGB(230, 40, 40), Material = Enum.Material.Neon, CanCollide = false })
	P({ Name = "ClockCap", Shape = Enum.PartType.Cylinder, Size = V(1.2, 2.2, 2.2), CFrame = CFrame.new(0, 0.6, 0) * FLAT, Color = BRASS, Material = Enum.Material.Metal, CanCollide = false })

	-- Title + floating gears
	local titleAnchor = P({ Name = "TitleAnchor", Size = V(1, 1, 1), Position = V(0, 24, 0), Transparency = 1, CanCollide = false })
	Build.billboard(
		titleAnchor,
		('<b>%s</b>\n<font color="#%s">%s</font>'):format(Config.GameName, BRASS:ToHex(), Config.Tagline),
		{ size = Vector2.new(44, 11), offset = V(0, 0, 0), maxDistance = 250, color = Color3.fromRGB(255, 240, 215) }
	)
	local bigGear = Build.gear(model, CFrame.new(0, 38, 0) * FLAT, 10, 1.5, 22, BRASS, Enum.Material.Metal)
	local smallGear = Build.gear(model, CFrame.new(15.4, 38, 0) * FLAT, 5, 1.5, 12, Color3.fromRGB(170, 120, 60), Enum.Material.Metal)

	-- Railing and an invisible barrier so nobody falls off
	local R, SEGMENTS = 74, 48
	for i = 1, SEGMENTS do
		local a = (i / SEGMENTS) * math.pi * 2
		local mid = (i + 0.5) / SEGMENTS * math.pi * 2
		local segLen = 2 * math.pi * R / SEGMENTS
		P({ Name = "Post", Size = V(0.8, 4, 0.8), Position = V(math.sin(a) * R, 2, math.cos(a) * R), Color = BRASS, Material = Enum.Material.Metal })
		local pos = V(math.sin(mid) * R, 4, math.cos(mid) * R)
		local tangent = V(math.cos(mid), 0, -math.sin(mid))
		P({ Name = "Rail", Size = V(0.5, 0.5, segLen + 0.4), CFrame = CFrame.lookAt(pos, pos + tangent), Color = BRASS, Material = Enum.Material.Metal })
		P({ Name = "Barrier", Size = V(1, 24, segLen + 0.6), CFrame = CFrame.lookAt(pos + V(0, 8, 0), pos + V(0, 8, 0) + tangent), Transparency = 1 })
	end

	-- Lamps
	for i = 0, 7 do
		local a = math.rad(22.5 + i * 45)
		local x, z = math.sin(a) * 68, math.cos(a) * 68
		P({ Name = "LampPost", Size = V(0.7, 11, 0.7), Position = V(x, 5.5, z), Color = Color3.fromRGB(40, 36, 40), Material = Enum.Material.Metal })
		local lantern = P({ Name = "Lantern", Shape = Enum.PartType.Ball, Size = V(1.8, 1.8, 1.8), Position = V(x, 11.6, z), Color = WARM, Material = Enum.Material.Neon })
		Build.light(lantern, WARM, 30, 1.2)
	end

	-- Portals
	local portals = {}
	for i, info in ipairs(Config.Rooms) do
		local a = math.rad(45 + (i - 1) * 90)
		local pos = V(math.sin(a) * 54, 0, math.cos(a) * 54)
		local cf = CFrame.lookAt(pos, V(0, 0, 0))

		P({ Name = "PortalStep", Size = V(15, 0.6, 6), CFrame = cf * CFrame.new(0, 0.3, 0), Color = Color3.fromRGB(50, 44, 58), Material = Enum.Material.Slate })
		for _, side in ipairs({ -1, 1 }) do
			P({ Name = "Pillar", Size = V(2, 15, 2), CFrame = cf * CFrame.new(side * 6, 7.5, 0), Color = BRASS, Material = Enum.Material.Metal })
			P({ Name = "PillarGem", Shape = Enum.PartType.Ball, Size = V(1.6, 1.6, 1.6), CFrame = cf * CFrame.new(side * 6, 16.8, 0), Color = info.Color, Material = Enum.Material.Neon })
		end
		P({ Name = "Lintel", Size = V(14, 2, 2.6), CFrame = cf * CFrame.new(0, 15, 0), Color = BRASS, Material = Enum.Material.Metal })

		local pane = P({
			Name = info.Id,
			Parent = portalsFolder,
			Size = V(10, 13.5, 0.6),
			CFrame = cf * CFrame.new(0, 7.35, 0),
			Color = info.Color,
			Material = Enum.Material.ForceField,
			CanCollide = false,
		})
		Build.light(pane, info.Color, 18, 2)

		local bb = Instance.new("BillboardGui")
		bb.Name = "Info"
		bb.Size = UDim2.fromScale(16, 6)
		bb.StudsOffset = V(0, 11, 0)
		bb.MaxDistance = 140
		bb.LightInfluence = 0
		bb.Parent = pane
		local title = Instance.new("TextLabel")
		title.Name = "Title"
		title.BackgroundTransparency = 1
		title.Size = UDim2.fromScale(1, 0.7)
		title.Font = Enum.Font.Antique
		title.TextScaled = true
		title.RichText = true
		title.TextColor3 = Color3.new(1, 1, 1)
		title.TextStrokeTransparency = 0.4
		title.Text = ('<font color="#%s"><b>%s</b></font>\n%s'):format(info.Color:ToHex(), info.Difficulty, info.Name)
		title.Parent = bb
		local status = Instance.new("TextLabel")
		status.Name = "Status"
		status.BackgroundTransparency = 1
		status.Position = UDim2.fromScale(0, 0.72)
		status.Size = UDim2.fromScale(1, 0.28)
		status.Font = Enum.Font.GothamMedium
		status.TextScaled = true
		status.TextColor3 = Color3.fromRGB(230, 230, 230)
		status.TextStrokeTransparency = 0.5
		status.Text = "..."
		status.Parent = bb

		-- Lectern with the room's tagline
		P({ Name = "Lectern", Size = V(0.8, 3, 0.8), CFrame = cf * CFrame.new(-9.5, 1.5, -1), Color = WOOD, Material = Enum.Material.Wood })
		local plate = P({
			Name = "LecternPlate",
			Size = V(3.6, 2.4, 0.2),
			CFrame = cf * CFrame.new(-9.5, 3.2, -1) * CFrame.Angles(math.rad(35), 0, 0),
			Color = WOOD,
			Material = Enum.Material.Wood,
		})
		Build.sign(plate, Enum.NormalId.Front, ("<i>%s</i>"):format(info.Blurb), { color = CREAM })

		portals[info.Id] = pane
	end

	-- Boards
	local function board(angleDeg, text, align)
		local a = math.rad(angleDeg)
		local pos = V(math.sin(a) * 64, 10, math.cos(a) * 64)
		local cf = CFrame.lookAt(pos, V(0, 10, 0))
		P({ Name = "BoardFrame", Size = V(27.5, 17.5, 0.8), CFrame = cf * CFrame.new(0, 0, 0.5), Color = BRASS, Material = Enum.Material.Metal })
		local b = P({ Name = "Board", Size = V(26, 16, 1), CFrame = cf, Color = WOOD, Material = Enum.Material.Wood })
		P({ Name = "BoardLeg", Size = V(1, 2, 1), CFrame = cf * CFrame.new(-10, -9, 0.5), Color = BRASS, Material = Enum.Material.Metal })
		P({ Name = "BoardLeg", Size = V(1, 2, 1), CFrame = cf * CFrame.new(10, -9, 0.5), Color = BRASS, Material = Enum.Material.Metal })
		return Build.sign(b, Enum.NormalId.Front, text, { color = CREAM, align = align, pps = 25 })
	end
	board(90, LORE)
	board(270, HOW_TO)
	local hallLabel = board(180, "<b>HALL OF TIME</b>\n\nLoading records...")

	-- Spawn
	local spawn = P({
		ClassName = "SpawnLocation",
		Name = "LobbySpawn",
		Size = V(8, 1, 8),
		CFrame = CFrame.lookAt(V(0, 0.5, 44), V(0, 0.5, 0)),
		Color = BRASS,
		Material = Enum.Material.Metal,
	})
	spawn.Neutral = true
	spawn.Duration = 0

	-- Animate clock hands (real server time, UTC) and the floating gears
	local hands = {
		{ part = hourHand, len = 8, y = 0.55, period = 43200 },
		{ part = minuteHand, len = 12.5, y = 0.75, period = 3600 },
		{ part = secondHand, len = 14, y = 0.9, period = 60 },
	}
	RunService.Heartbeat:Connect(function()
		local t = workspace:GetServerTimeNow()
		for _, h in ipairs(hands) do
			local a = (t % h.period) / h.period * math.pi * 2
			h.part.CFrame = CFrame.new(0, h.y, 0) * CFrame.Angles(0, -a, 0) * CFrame.new(0, 0, -h.len / 2 + 1)
		end
		bigGear.setAngle(t * 0.2)
		smallGear.setAngle(-t * 0.4 + 0.13)
	end)

	return {
		spawnCF = CFrame.lookAt(V(0, 3.5, 44), V(0, 3.5, 0)),
		portals = portals,
		setBoard = function(text)
			hallLabel.Text = text
		end,
	}
end

return Lobby

end

-- ========================= MODULE: Study =========================
__modules["Study"] = function()
--[[
	ROOM 1 — THE TICKING STUDY (EASY)
	Elias's Victorian workshop. The grandfather clock has stopped because its three
	brass gears ("hearts") were hidden around the room.

	Puzzle: read the riddle note -> find 3 gears (fireplace, top of bookshelf,
	under the armchair) -> insert them into the mechanism next to the door.
]]

local RunService = game:GetService("RunService")
local Build = __require("Build")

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

end

-- ========================= MODULE: Greenhouse =========================
__modules["Greenhouse"] = function()
--[[
	ROOM 2 — THE FROZEN GREENHOUSE (MEDIUM)
	Elias's winter garden, frozen at the instant time broke. Snow falls indoors.

	Stage 1: Four frozen flower beds (Red, Yellow, Blue, Purple) hold a random number
	         of blooms. Enter the counts in RAINBOW order on the Frost Lock keypad.
	Stage 2: A cabinet thaws open. Its scroll describes four colours in riddle-words
	         (random order each round). Turn the heat valves in that order.
]]

local Build = __require("Build")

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

end

-- ========================= MODULE: Observatory =========================
__modules["Observatory"] = function()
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

local Build = __require("Build")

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

end

-- ========================= MODULE: Heart =========================
__modules["Heart"] = function()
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
local Build = __require("Build")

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

end

-- ========================= MAIN =========================
--[[
	CHRONO VAULT — server entry point
	Script: ServerScriptService > ChronoVault > Main

	Builds the whole map from code, runs the rooms, timers, hints, saving and leaderboards.
]]

print("[ChronoVault] 1/4 Server script started")

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Lighting = game:GetService("Lighting")

local Config = __require("Config")
local Build = __require("Build")
local Data = __require("DataService")
local Lobby = __require("Lobby")

local RED = Color3.fromRGB(255, 80, 60)
local GREEN = Color3.fromRGB(120, 255, 140)
local GREY = Color3.fromRGB(210, 210, 210)

--------------------------------------------------------------------------------
-- 1. Clean the default template + set the mood
--------------------------------------------------------------------------------
for _, name in ipairs({ "Baseplate", "SpawnLocation" }) do
	local obj = workspace:FindFirstChild(name)
	if obj and obj:IsA("BasePart") then
		obj:Destroy()
	end
end

Lighting.ClockTime = 20
Lighting.Brightness = 1.5
Lighting.Ambient = Color3.fromRGB(70, 62, 80)
Lighting.OutdoorAmbient = Color3.fromRGB(95, 85, 120)

local function ensureEffect(className, props)
	local obj = Lighting:FindFirstChildOfClass(className) or Instance.new(className)
	for k, v in pairs(props) do
		obj[k] = v
	end
	obj.Parent = Lighting
end
ensureEffect("Atmosphere", { Density = 0.3, Offset = 0.1, Color = Color3.fromRGB(150, 120, 170), Decay = Color3.fromRGB(60, 40, 80), Glare = 0.2, Haze = 1.4 })
ensureEffect("BloomEffect", { Intensity = 0.7, Size = 28, Threshold = 1.4 })
ensureEffect("ColorCorrectionEffect", { Contrast = 0.08, Saturation = 0.08, TintColor = Color3.fromRGB(255, 244, 232) })

--------------------------------------------------------------------------------
-- 2. Remotes
--------------------------------------------------------------------------------
local remotesFolder = Instance.new("Folder")
remotesFolder.Name = "Remotes"
local function remote(className, name)
	local r = Instance.new(className)
	r.Name = name
	r.Parent = remotesFolder
	return r
end
local R = {
	RoomState = remote("RemoteEvent", "RoomState"), -- S->C  HUD state
	Notify = remote("RemoteEvent", "Notify"), -- S->C  toast message
	Keypad = remote("RemoteEvent", "Keypad"), -- S->C  open/close keypad
	Finished = remote("RemoteEvent", "Finished"), -- S->C  escape results
	Profile = remote("RemoteEvent", "Profile"), -- S->C  unlocks + best times
	SubmitCode = remote("RemoteEvent", "SubmitCode"), -- C->S  keypad code
	LeaveRoom = remote("RemoteEvent", "LeaveRoom"), -- C->S  give up
	RequestHint = remote("RemoteFunction", "RequestHint"), -- C->S  returns hint text
}
remotesFolder.Parent = ReplicatedStorage

--------------------------------------------------------------------------------
-- 3. Map
--------------------------------------------------------------------------------
local root = Instance.new("Folder")
root.Name = "ChronoVault"
root.Parent = workspace

print("[ChronoVault] 2/4 Modules loaded, building lobby...")
local lobby = Lobby.build(root, Config)
print("[ChronoVault] 3/4 Lobby built, building rooms...")

local rooms = {} -- [roomId] = room
local sessions = {} -- [player] = session

local function now()
	return workspace:GetServerTimeNow()
end

local function notify(player, text, color, duration)
	R.Notify:FireClient(player, text, color, duration)
end

local function sendState(player)
	local s = sessions[player]
	if not s then
		return
	end
	local room = s.roomId and rooms[s.roomId]
	if room then
		R.RoomState:FireClient(player, {
			inRoom = true,
			id = room.info.Id,
			name = room.info.Name,
			difficulty = room.info.Difficulty,
			color = room.info.Color,
			start = s.startTime,
			penalty = s.penalty,
			deadline = room.deadline,
			solved = room.solved,
		})
	else
		R.RoomState:FireClient(player, { inRoom = false })
	end
end

local function broadcastState(room)
	for p in pairs(room.players) do
		sendState(p)
	end
end

local function sendProfile(player)
	local profile = Data.profile(player)
	if profile then
		R.Profile:FireClient(player, profile)
	end
end

local function leaveRoom(player, teleport)
	local s = sessions[player]
	if not s or not s.roomId then
		return
	end
	local room = rooms[s.roomId]
	room.players[player] = nil
	s.roomId = nil
	if teleport then
		local char = player.Character
		if char and char:FindFirstChild("HumanoidRootPart") then
			char:PivotTo(lobby.spawnCF + Vector3.new(math.random(-4, 4), 0, math.random(-4, 4)))
		end
	end
	R.Keypad:FireClient(player, nil)
	sendState(player)
end

local function resetRoom(room)
	room.impl.reset()
	room.shell.closeDoor()
	room.solved = false
	room.dirty = false
	room.deadline = nil
end

local function solveRoom(room)
	if room.solved then
		return
	end
	room.solved = true
	room.deadline = nil
	room.shell.openDoor()
	Build.sound(room.shell.door, Config.Sounds.Door, 0.8, 0.7)
	for p in pairs(room.players) do
		notify(p, "🔓 The exit door grinds open! Get to the green pad.", GREEN, 6)
	end
	broadcastState(room)
end

local function failRoom(room, reason)
	local list = {}
	for p in pairs(room.players) do
		table.insert(list, p)
	end
	for _, p in ipairs(list) do
		notify(p, reason, RED, 7)
		leaveRoom(p, true)
	end
	resetRoom(room)
end

local function addTime(room, seconds)
	if not room.deadline or room.solved then
		return
	end
	room.deadline += seconds
	if room.impl.onDeadline then
		room.impl.onDeadline(room.deadline)
	end
	broadcastState(room)
end

-- The toolkit every room module gets.
local function makeCtx(room)
	local info, model, center = room.info, room.model, room.center
	local ctx = { model = model, center = center, info = info, shell = room.shell, config = Config }

	function ctx.at(x, y, z)
		return center + Vector3.new(x, y, z)
	end

	function ctx.part(props)
		props.Parent = props.Parent or model
		return Build.part(props)
	end

	-- ProximityPrompt that only reacts to players who are actually in this room.
	function ctx.prompt(part, action, object, callback, opts)
		opts = opts or {}
		local pp = Instance.new("ProximityPrompt")
		pp.ActionText = action
		pp.ObjectText = object or ""
		pp.HoldDuration = opts.hold or 0
		pp.MaxActivationDistance = opts.distance or 9
		pp.RequiresLineOfSight = false
		pp.Parent = part
		pp.Triggered:Connect(function(player)
			if room.players[player] then
				callback(player)
			end
		end)
		return pp
	end

	function ctx.notify(text, color, duration)
		for p in pairs(room.players) do
			notify(p, text, color, duration)
		end
	end

	function ctx.notifyPlayer(player, text, color, duration)
		notify(player, text, color, duration)
	end

	function ctx.openKeypad(player, title, digits)
		R.Keypad:FireClient(player, { room = info.Id, title = title, digits = digits })
	end

	function ctx.closeKeypads()
		for p in pairs(room.players) do
			R.Keypad:FireClient(p, nil)
		end
	end

	function ctx.solve()
		solveRoom(room)
	end

	function ctx.isSolved()
		return room.solved
	end

	function ctx.addTime(seconds)
		addTime(room, seconds)
	end

	function ctx.sound(parent, key, speed, volume)
		Build.sound(parent, Config.Sounds[key], volume, speed)
	end

	return ctx
end

local function finishRoom(player, room)
	local s = sessions[player]
	local elapsed = now() - s.startTime + s.penalty
	elapsed = math.floor(elapsed * 100 + 0.5) / 100
	local penalty = s.penalty
	leaveRoom(player, true)

	local best, newBest, unlocked = Data.recordEscape(player, room.info.Id, room.index, elapsed, room.info.Points)
	R.Finished:FireClient(player, {
		name = room.info.Name,
		difficulty = room.info.Difficulty,
		color = room.info.Color,
		time = elapsed,
		best = best or elapsed,
		newBest = newBest,
		points = room.info.Points,
		penalty = penalty,
	})
	sendProfile(player)

	for _, other in ipairs(Players:GetPlayers()) do
		if other ~= player then
			notify(other, ("⏱ %s escaped %s in %s!"):format(player.DisplayName, room.info.Name, Data.formatTime(elapsed)), room.info.Color, 5)
		end
	end
	if unlocked then
		local nextInfo = Config.Rooms[room.index + 1]
		if nextInfo then
			notify(player, ("🔑 UNLOCKED: %s (%s)"):format(nextInfo.Name, nextInfo.Difficulty), nextInfo.Color, 8)
		end
	end
end

-- Each room is built inside pcall so one broken room can't stop the rest of the game.
for index, info in ipairs(Config.Rooms) do
	local ok, err = pcall(function()
		local module = __require(info.Id)
		local model = Instance.new("Model")
		model.Name = info.Id
		model.Parent = root

		local room = {
			info = info,
			index = index,
			model = model,
			center = Vector3.new((index - 2.5) * 170, 300, 0),
			players = {},
			solved = false,
			dirty = false,
			deadline = nil,
		}
		room.shell = Build.shell(model, room.center, module.Size, module.Theme)
		room.impl = module.build(makeCtx(room))
		room.impl.reset()
		rooms[info.Id] = room

		room.shell.exitPad.Touched:Connect(function(hit)
			local player = Players:GetPlayerFromCharacter(hit.Parent)
			local s = player and sessions[player]
			if s and s.roomId == info.Id and room.solved then
				finishRoom(player, room)
			end
		end)
	end)
	if ok then
		print("[ChronoVault]     room built: " .. info.Name)
	else
		warn("[ChronoVault] ROOM FAILED: " .. info.Name .. " -> " .. tostring(err))
	end
end

--------------------------------------------------------------------------------
-- 4. Entering rooms
--------------------------------------------------------------------------------
local function enterRoom(player, roomId)
	local s, room = sessions[player], rooms[roomId]
	print(("[ChronoVault] %s is trying to enter %s"):format(player.Name, roomId))
	if not s then
		warn("[ChronoVault] no session for " .. player.Name)
		return
	end
	if s.roomId then
		return
	end
	if not room then
		notify(player, "⚠ This room failed to build. Check Output for a ROOM FAILED message.", RED, 5)
		warn("[ChronoVault] room missing (failed to build): " .. tostring(roomId))
		return
	end
	if not Data.get(player) then
		notify(player, "Your save is still loading - try again in a second.", GREY, 3)
		return
	end
	if not Data.isUnlocked(player, room.index) then
		local prev = Config.Rooms[room.index - 1]
		notify(player, ("🔒 Locked. Escape %s first."):format(prev and prev.Name or "the previous room"), GREY, 3)
		return
	end
	if room.solved then
		notify(player, "Another team is walking out of this room. Give it a few seconds.", GREY, 3)
		return
	end
	local char = player.Character
	if not char or not char:FindFirstChild("HumanoidRootPart") then
		return
	end

	-- Make sure the room's floor has streamed in before we drop the player there.
	local spawnCF = room.shell.spawn
	if workspace.StreamingEnabled then
		pcall(function()
			player:RequestStreamAroundAsync(spawnCF.Position, 5)
		end)
	end
	if s.roomId or not player.Parent or room.solved then
		return
	end

	if room.dirty and next(room.players) == nil then
		resetRoom(room)
	end

	s.roomId = roomId
	s.startTime = now()
	s.penalty = 0
	s.hintStage = nil
	s.hintIdx = 0
	s.lastHint = -math.huge
	room.players[player] = true
	room.dirty = true

	char:PivotTo(spawnCF + Vector3.new(math.random(-4, 4), 0, math.random(0, 3)))

	if room.info.TimeLimit and not room.deadline then
		room.deadline = now() + room.info.TimeLimit
		if room.impl.onDeadline then
			room.impl.onDeadline(room.deadline)
		end
	end

	notify(player, ("%s  ·  %s"):format(room.info.Name, room.info.Difficulty), room.info.Color, 4)
	if room.impl.onEnter then
		room.impl.onEnter(player)
	end
	broadcastState(room)
end

local function tryEnter(player, roomId)
	local char = player.Character
	local hum = char and char:FindFirstChildOfClass("Humanoid")
	local s = sessions[player]
	if not hum or hum.Health <= 0 or not s or s.roomId then
		return
	end
	if s.portalCooldown and os.clock() - s.portalCooldown < 2 then
		return
	end
	s.portalCooldown = os.clock()
	enterRoom(player, roomId)
end

for roomId, portal in pairs(lobby.portals) do
	-- Way 1: walk into the portal
	portal.Touched:Connect(function(hit)
		local player = Players:GetPlayerFromCharacter(hit.Parent)
		if player then
			tryEnter(player, roomId)
		end
	end)

	-- Way 2: press E at the portal (backup, and easier on mobile)
	local prompt = Instance.new("ProximityPrompt")
	prompt.ActionText = "Enter"
	prompt.ObjectText = portal.Name
	prompt.MaxActivationDistance = 12
	prompt.RequiresLineOfSight = false
	prompt.Parent = portal
	prompt.Triggered:Connect(function(player)
		tryEnter(player, roomId)
	end)
end

--------------------------------------------------------------------------------
-- 5. Remotes from the client
--------------------------------------------------------------------------------
R.SubmitCode.OnServerEvent:Connect(function(player, roomId, code)
	if typeof(roomId) ~= "string" or typeof(code) ~= "string" or #code > 8 then
		return
	end
	local s = sessions[player]
	if not s or s.roomId ~= roomId then
		return
	end
	local t = os.clock()
	if s.lastCode and t - s.lastCode < 0.75 then
		return
	end
	s.lastCode = t
	local room = rooms[roomId]
	if room and room.impl.onCode then
		room.impl.onCode(player, code)
	end
end)

R.LeaveRoom.OnServerEvent:Connect(function(player)
	local s = sessions[player]
	if s and s.roomId then
		leaveRoom(player, true)
		notify(player, "You slipped back through time to the plaza.", GREY, 3)
	end
end)

R.RequestHint.OnServerInvoke = function(player)
	local s = sessions[player]
	if not s or not s.roomId then
		return "Hints only work inside a room."
	end
	local t = os.clock()
	local wait = Config.HintCooldown - (t - s.lastHint)
	if wait > 0 then
		return ("Your hint is recharging... %ds"):format(math.ceil(wait))
	end
	local room = rooms[s.roomId]
	local stage = room.impl.getStage()
	local list = room.impl.hints[stage]
	if not list then
		return "The door is open - get to the green pad!"
	end
	if s.hintStage ~= stage then
		s.hintStage = stage
		s.hintIdx = 0
	end
	if s.hintIdx >= #list then
		return "No more hints for this step. Last one: " .. list[#list]
	end
	s.hintIdx += 1
	s.lastHint = t
	s.penalty += Config.HintPenalty
	sendState(player)
	return ("%s  (+%ds)"):format(list[s.hintIdx], Config.HintPenalty)
end

--------------------------------------------------------------------------------
-- 6. Players
--------------------------------------------------------------------------------
local function hookCharacter(player, char)
	local hum = char:WaitForChild("Humanoid", 10)
	if not hum then
		return
	end
	hum.Died:Connect(function()
		local s = sessions[player]
		if s and s.roomId then
			leaveRoom(player, false)
			notify(player, "☠ You were lost to time. Try the room again!", RED, 5)
		end
	end)
end

local function onPlayerAdded(player)
	if sessions[player] then
		return
	end
	sessions[player] = { roomId = nil, penalty = 0, lastHint = -math.huge }
	player.CharacterAdded:Connect(function(char)
		hookCharacter(player, char)
	end)
	if player.Character then
		task.spawn(hookCharacter, player, player.Character)
	end
	Data.load(player)
	sendProfile(player)
	sendState(player)
end

Players.PlayerAdded:Connect(onPlayerAdded)
for _, p in ipairs(Players:GetPlayers()) do
	task.spawn(onPlayerAdded, p)
end

Players.PlayerRemoving:Connect(function(player)
	leaveRoom(player, false)
	Data.release(player)
	sessions[player] = nil
end)

game:BindToClose(function()
	Data.saveAll()
end)

--------------------------------------------------------------------------------
-- 7. Loops: deadlines, auto-reset, autosave, Hall of Time board
--------------------------------------------------------------------------------
task.spawn(function()
	while true do
		task.wait(1)
		local t = now()
		for _, room in pairs(rooms) do
			if room.deadline and not room.solved and t >= room.deadline then
				failRoom(room, "⌛ TIME'S UP. The molten brass swallowed the room...")
			elseif room.dirty and next(room.players) == nil then
				resetRoom(room)
			end
		end
	end
end)

task.spawn(function()
	while true do
		task.wait(120)
		Data.saveAll()
	end
end)

task.spawn(function()
	while true do
		local lines = { "<b>HALL OF TIME</b>  <i>(fastest escapes)</i>", "" }
		for _, info in ipairs(Config.Rooms) do
			table.insert(lines, ('<font color="#%s"><b>%s</b> · %s</font>'):format(info.Color:ToHex(), info.Difficulty, info.Name))
			local top = Data.getTop(info.Id, 3)
			if #top == 0 then
				table.insert(lines, "   No records yet. Be the first.")
			end
			for rank, entry in ipairs(top) do
				table.insert(lines, ("   %d. %s - %s"):format(rank, entry.name, Data.formatTime(entry.time)))
			end
			table.insert(lines, "")
		end
		lobby.setBoard(table.concat(lines, "\n"))
		task.wait(90)
	end
end)

local built = 0
for _ in pairs(rooms) do
	built += 1
end
print(("[ChronoVault] 4/4 Map built. %d/%d rooms ready. Walk into a portal!"):format(built, #Config.Rooms))
