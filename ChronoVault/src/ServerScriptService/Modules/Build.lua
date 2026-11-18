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
