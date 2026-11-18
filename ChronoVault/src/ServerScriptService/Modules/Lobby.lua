--[[
	Lobby — "The Clockwork Plaza": a floating marble disc with a giant working clock
	on the floor (shows real server time), four portals, and record boards.
	ModuleScript: ServerScriptService > ChronoVault > Modules > Lobby
]]

local RunService = game:GetService("RunService")
local Build = require(script.Parent:WaitForChild("Build"))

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
